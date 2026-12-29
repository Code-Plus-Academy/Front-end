# FocusGram Backend Integration Inventory: API & GraphQL Audit

**Generated For:** Android Integration & Migration Engineering Team  
**Audit Scope:** Complete FocusGram Web Codebase (441 repository files across `src/`, `app/`, `proto/`, configuration)  
**Security Classification:** Strict Redaction Applied (Zero sensitive credentials, secrets, or private tokens exposed)  
**Deliverable Document:** `FOCUSGRAM_API_GRAPHQL_INTEGRATION_INVENTORY.md`  

---

## 1. Executive Summary

### 1.1 Purpose & Scope
This document provides an exhaustive, empirically verified backend integration inventory of the FocusGram application. It was compiled via a comprehensive AST and textual scan of 441 source files across the client codebase. The purpose is to provide the Android engineering team with an exact reference manual of all active, legacy, and expected backend contracts to safely migrate and integrate the native Android application.

### 1.2 Key Discovery Metrics
- **REST Endpoints Discovered:** **135+ distinct endpoints** (represented across **211 client call permutations** and 356 individual call sites across 15 functional domains).
- **GraphQL Queries Discovered:** **17 distinct operations** (defined in `src/api/graphql.js`).
- **GraphQL Mutations Discovered:** **14 distinct operations** (defined in `src/api/graphql.js`).
- **GraphQL Subscriptions Discovered:** **0** (no WebSocket/GraphQL subscription transport found; real-time updates use SSE and delta polling).
- **Upload / Media Mechanisms Discovered:** **4 endpoints** (`/upload/media`, `/upload/avatar`, `/upload/story`, and internal Next.js proxy `/api/upload/media`).
- **REST → GraphQL Feature Mappings:** **22 core features mapped**.
- **Target GraphQL Contract Mismatches:** **29 items** (22 operations specified in the target FocusGram contract are completely absent from client GraphQL and run on REST; 7 structural schema discrepancies).
- **Unresolved Backend Architecture Items:** **12 items** requiring explicit backend team confirmation (token TTLs, OAuth client IDs, upload storage strategy, etc.).

### 1.3 Architectural Reality: The Dual-Stack Hybrid
The audit reveals that FocusGram operates in a transitional **dual-stack hybrid architecture**:
1. **Content & Interaction Layer (GraphQL Active with REST Fallback):**
   - Operations covering the main Feed, Posts, Post Comments, Stories, Explore/Search, Videos, Shorts, Video Comments, and Direct Messaging are implemented via GraphQL (`POST /graphql` using Axios).
   - A resilient fallback mechanism (`logGraphQLFallback`) catches GraphQL failures, network errors, or feature-flag deactivations (`NEXT_PUBLIC_ENABLE_GRAPHQL=false`) and transparently falls back to legacy REST endpoints.
2. **Identity, Governance & Core Business Layer (100% REST):**
   - The entire Authentication lifecycle (Registration, Login, Multi-Factor Authentication, OTP verification, Password Reset), User Profiles, Follow/Unfollow relationships, Saved Containers, Notes/Colleges Arena, Career Applications, Support Standing, and Settings are **100% REST-based**.
   - None of the 22 identity and governance operations specified in the target FocusGram GraphQL contract (e.g., `Login`, `Register`, `Me`, `FollowUser`, `ConsentStatus`) currently exist in the client GraphQL layer.

---

## 2. Backend Base URL & Configuration Locations

### 2.1 Configuration Key Inventory
All backend endpoint resolution is controlled by environment variables and client configuration classes. No hardcoded production URLs or private API secrets should ever be exposed.

| Environment Variable / Config Key | Source File | Purpose | Sample / Redacted Value |
|---|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `src/api/axios.js`, `src/utils/notesApi.js` | Primary backend REST and GraphQL base URL | `http://localhost:3001/api` (fallback) / `[REDACTED — SECRET VALUE PRESENT]` |
| `NEXT_PUBLIC_ENABLE_GRAPHQL` | `src/api/graphql.js` | Global feature toggle for GraphQL operations (defaults to `true`; set to `false` or `0` to force REST fallback) | `true` |
| `NEXT_PUBLIC_SUPABASE_URL` | `src/lib/supabaseClient.js` | Supabase Social DB instance URL | `[REDACTED — SECRET VALUE PRESENT]` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `src/lib/supabaseClient.js` | Supabase Social DB public anonymous key | `[REDACTED — SECRET VALUE PRESENT]` |
| `NEXT_PUBLIC_SUPABASE_CONTENT_URL` | `src/lib/supabaseContent.js` | Supabase Content DB instance URL | `[REDACTED — SECRET VALUE PRESENT]` |
| `NEXT_PUBLIC_SUPABASE_CONTENT_ANON_KEY` | `src/lib/supabaseContent.js` | Supabase Content DB public anonymous key | `[REDACTED — SECRET VALUE PRESENT]` |
| `NEXT_PUBLIC_CDN_BASE_URL` | `src/utils/mediaUtils.js` | Base CDN domain for resolving image and video URLs | `[REDACTED — SECRET VALUE PRESENT]` |
| `NEXT_PUBLIC_MEDIA_BASE_URL` | `src/utils/mediaUtils.js` | Fallback CDN / Media storage URL | `[REDACTED — SECRET VALUE PRESENT]` |
| `NEXT_PUBLIC_CLOUDFRONT_DOMAIN` | `src/utils/s3MediaClient.js` | AWS CloudFront distribution domain for media delivery | `[REDACTED — SECRET VALUE PRESENT]` |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | `src/components/providers/AnalyticsProvider.jsx` | Google Analytics 4 tracking identifier | `[REDACTED — SECRET VALUE PRESENT]` |

### 2.2 Base URL Resolution Logic
In `src/api/axios.js` and `src/utils/notesApi.js`, base URL resolution follows this exact sequence:
1. Read `process.env.NEXT_PUBLIC_API_BASE_URL`.
2. In browser environments (`typeof window !== 'undefined'`):
   - If the URL includes `localhost` and `window.location.hostname` is not `localhost`, replace `localhost` with `window.location.hostname` (enables LAN/mobile web debugging).
   - If not provided, fallback to `http://${window.location.hostname}:3001/api`.
3. In SSR / Node environments:
   - If not provided, fallback to `http://localhost:3001/api`.
4. Ensure the trailing path ends in `/api` (strips trailing slash and appends `/api` if missing).

---

## 3. Complete REST Endpoint Inventory

The 135+ REST endpoints are organized into 15 functional domains.

### Domain 1: Authentication & Session Management
All requests use Base URL (`baseApiUrl`). Headers include `Content-Type: application/json`, `withCredentials: true` (cookie `cpa_token`), and `Authorization: Bearer <cpa_access_token>` when authenticated.

| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `POST` | `/auth/login` | No | Body: `{ email, password }` | `{ access_token, user, mfa_required?: boolean, factor_id?: string }` | Active | `src/views/auth/Login.jsx`, `src/components/auth/AuthPromptModal.jsx`, `src/components/ui/LoginPromptModal.jsx` |
| `POST` | `/auth/logout` | Yes | Body: `{}` | `{ success: true }` | Active | `src/context/AuthContext.jsx` |
| `POST` | `/auth/refresh` | Cookie | None (sends `cpa_token` cookie) | `{ access_token: string, user?: object }` | Active | `src/api/axios.js` (401 interceptor) |
| `GET` | `/auth/me` | Yes | None | `{ user: object }` | Active | `src/context/AuthContext.jsx`, `src/components/stories/AddToSnippetModal.jsx` |
| `POST` | `/auth/register/start` | No | Body: `{ email }` | `{ success: true, message: string }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `POST` | `/auth/verify-email-otp` | No | Body: `{ email, otp }` | `{ verified: true, session_token?: string }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `POST` | `/auth/resend-verification` | No | Body: `{ email }` | `{ success: true }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `GET` | `/auth/register/username-available` | No | Query: `?username=${username}` | `{ available: boolean }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `PATCH` | `/auth/register/identity` | Optional | Body: `{ username, fullName, password }` | `{ success: true, step: string }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `PATCH` | `/auth/register/profile` | Optional | Body: FormData `{ avatar, bio, location }` | `{ success: true, avatar_url?: string }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `PATCH` | `/auth/register/account-type` | Optional | Body: `{ account_type: string }` | `{ success: true }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `PATCH` | `/auth/register/interests` | Optional | Body: `{ interests: string[] }` | `{ success: true }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `POST` | `/auth/register/parental-consent` | No | Body: `{ guardianEmail, minorAge }` | `{ consent_requested: true }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `POST` | `/auth/register/complete` | Optional | Body: `{}` | `{ access_token, user }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `GET` | `/auth/register/status` | Optional | None | `{ step: string, completed: boolean }` | Active | `src/views/auth/RegisterFlow.jsx` |
| `POST` | `/auth/forgot-password` | No | Body: `{ email }` | `{ success: true, message: string }` | Active | `src/views/auth/ForgotPassword.jsx` |
| `POST` | `/auth/verify-otp` | No | Body: `{ email, otp, type?: string }` | `{ reset_token: string, verified: boolean }` | Active | `src/views/auth/RecoveryFlow.jsx` |
| `GET` | `/auth/verify-reset-token` | No | Query: `?token=${token}` | `{ valid: boolean, email?: string }` | Active | `src/views/auth/ResetPassword.jsx` |
| `POST` | `/auth/reset-password` | No | Body: `{ token, password, confirmPassword }` | `{ success: true }` | Active | `src/views/auth/ResetPassword.jsx`, `src/views/auth/RecoveryFlow.jsx` |
| `POST` | `/auth/change-password` | Yes | Body: `{ currentPassword, newPassword }` | `{ success: true }` | Active | `src/views/Settings.jsx` |
| `GET` | `/auth/google` | No | Query: `?origin=${origin}&redirect=${path}` | HTTP 302 Redirect to Google OAuth Consent | Active | `src/utils/navigation.js`, `src/views/auth/Login.jsx` |
| `GET` | `/auth/github` | No | Query: `?origin=${origin}&redirect=${path}` | HTTP 302 Redirect to GitHub OAuth Consent | Active | `src/utils/navigation.js`, `src/views/auth/Login.jsx` |
| `GET` | `/auth/devices` | Yes | None | `{ devices: Array<{ id, user_agent, ip, last_active, is_current }> }` | Active | `src/views/Settings.jsx` |
| `DELETE` | `/auth/devices/${id}` | Yes | Path: `id` | `{ success: true }` | Active | `src/views/Settings.jsx` |
| `GET` | `/auth/sessions` | Yes | None | `{ sessions: Array<{ id, created_at, last_seen, browser, os }> }` | Active | `src/views/Settings.jsx` |
| `DELETE` | `/auth/sessions/${id}` | Yes | Path: `id` | `{ success: true }` | Active | `src/views/Settings.jsx` |
| `POST` | `/auth/logout-all` | Yes | Body: `{}` | `{ success: true, count: number }` | Active | `src/views/Settings.jsx` |
| `POST` | `/auth/mfa/save-backup-codes` | Yes | Body: `{ codes: string[] }` | `{ success: true }` | Active | `src/lib/mfa.js` |
| `POST` | `/auth/mfa/verify-backup-code` | Yes | Body: `{ code: string }` | `{ verified: boolean }` | Active | `src/lib/mfa.js` |

### Domain 2: Users, Profiles & Relationships
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/users/${id}` | Optional | Path: `id` | `{ user: object }` | Active | `src/views/PublicProfile.jsx` |
| `GET` | `/users/${username}/profile` | Optional | Path: `username` | `{ profile: object, stats: object }` | Active | `src/views/PublicProfile.jsx` |
| `PATCH` | `/users/${id}` | Yes | Path: `id`, Body: `{ name, bio, location, website, ... }` | `{ user: object }` | Active | `src/views/Settings.jsx` |
| `GET` | `/users/search` | Optional | Query: `?q=${query}&limit=${limit}` | `{ users: Array<object> }` | Active | `src/views/SearchPage.jsx` |
| `POST` | `/users/${id}/follow` | Yes | Path: `id` | `{ following: boolean, status: 'following'|'requested' }` | Active | `src/views/PublicProfile.jsx`, `src/views/Social.jsx` |
| `POST` | `/users/${id}/unfollow` | Yes | Path: `id` | `{ following: false }` | Active | `src/views/PublicProfile.jsx`, `src/views/Social.jsx` |
| `GET` | `/users/${id}/followers` | Optional | Path: `id`, Query: `?page=${page}` | `{ followers: Array<object>, total: number }` | Active | `src/views/PublicProfile.jsx` |
| `GET` | `/users/${id}/following` | Optional | Path: `id`, Query: `?page=${page}` | `{ following: Array<object>, total: number }` | Active | `src/views/PublicProfile.jsx` |
| `GET` | `/users/follow-requests` | Yes | Query: `?limit=${limit}` | `{ requests: Array<object> }` | Active | `src/views/Notifications.jsx` |
| `POST` | `/users/follow-requests/${id}/accept` | Yes | Path: `id` | `{ success: true }` | Active | `src/views/Notifications.jsx` |
| `POST` | `/users/follow-requests/${id}/reject` | Yes | Path: `id` | `{ success: true }` | Active | `src/views/Notifications.jsx` |
| `GET` | `/users/${id}/stats` | Optional | Path: `id` | `{ posts_count, followers_count, following_count }` | Active | `src/views/PublicProfile.jsx` |
| `POST` | `/users/${id}/block` | Yes | Path: `id` | `{ blocked: true }` | Active | `src/views/PublicProfile.jsx` |
| `POST` | `/users/${id}/unblock` | Yes | Path: `id` | `{ blocked: false }` | Active | `src/views/Settings.jsx` |
| `GET` | `/users/blocked` | Yes | None | `{ blocked_users: Array<object> }` | Active | `src/views/Settings.jsx` |

### Domain 3: Posts, Articles & Feed (REST Endpoints / Fallbacks)
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/posts` | Optional | Query: `?page=${page}&limit=${limit}&filter=${filter}` | `{ posts: Array<object>, hasMore: boolean }` | Fallback | `src/views/Feed.jsx`, `src/views/Social.jsx` |
| `GET` | `/posts/${id}` | Optional | Path: `id` | `{ post: object }` | Fallback | `src/views/PostDetail.jsx` |
| `POST` | `/posts` | Yes | Body: `{ content, media_urls, tags, ... }` | `{ post: object }` | Active | `src/views/NewPost.jsx` |
| `PUT` | `/posts/${id}` | Yes | Path: `id`, Body: updated post fields | `{ post: object }` | Active | `src/views/EditPost.jsx` |
| `DELETE` | `/posts/${id}` | Yes | Path: `id` | `{ success: true }` | Active | `src/components/posts/PostCard.jsx` |
| `POST` | `/posts/${id}/clap` | Yes | Path: `id` | `{ clapCount: number, userClapped: boolean }` | Fallback | `src/components/posts/PostCard.jsx` |
| `DELETE` | `/posts/${id}/clap` | Yes | Path: `id` | `{ clapCount: number, userClapped: false }` | Fallback | `src/components/posts/PostCard.jsx` |
| `GET` | `/posts/${id}/comments` | Optional | Path: `id`, Query: `?limit=${limit}` | `{ comments: Array<object> }` | Fallback | `src/components/ui/CommentSheet.jsx` |
| `POST` | `/posts/${id}/comments` | Yes | Path: `id`, Body: `{ text, parent_id? }` | `{ comment: object }` | Fallback | `src/components/ui/CommentSheet.jsx` |
| `DELETE` | `/posts/${id}/comments/${commentId}` | Yes | Path: `id`, `commentId` | `{ success: true }` | Fallback | `src/components/ui/CommentSheet.jsx` |
| `GET` | `/articles` | Optional | Query: `?tag=${tag}&page=${page}` | `{ articles: Array<object> }` | Active | `app/articles/page.jsx` |
| `GET` | `/articles/${slug}` | Optional | Path: `slug` | `{ article: object }` | Active | `app/articles/[slug]/page.jsx` |

### Domain 4: Stories & Snippets
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/stories` | Optional | None | `{ stories: Array<object> }` | Fallback | `src/components/stories/StoryBar.jsx` |
| `POST` | `/stories` | Yes | Body: `{ media_url, caption, duration }` | `{ story: object }` | Fallback | `src/components/stories/CreateStoryModal.jsx` |
| `DELETE` | `/stories/${id}` | Yes | Path: `id` | `{ success: true }` | Fallback | `src/components/stories/StoryModal.jsx` |
| `POST` | `/stories/${id}/view` | Yes | Path: `id` | `{ viewed: true }` | Active | `src/components/stories/StoryModal.jsx` |
| `POST` | `/upload/story` | Yes | Body: FormData `{ file, duration }` | `{ url: string, media_type: string }` | Active | `src/components/stories/CreateStoryModal.jsx` |

### Domain 5: Videos & Shorts
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/videos` | Optional | Query: `?category=${cat}&limit=${limit}` | `{ videos: Array<object>, nextCursor }` | Fallback | `src/views/VideosPage.jsx` |
| `GET` | `/videos/${id}` | Optional | Path: `id` | `{ video: object }` | Fallback | `src/views/VideoDetailPage.jsx` |
| `GET` | `/shorts` | Optional | Query: `?category=${cat}&cursor=${c}` | `{ shorts: Array<object>, nextCursor }` | Fallback | `src/views/ShortsPage.jsx` |
| `POST` | `/videos/${id}/like` | Yes | Path: `id` | `{ liked: boolean, likeCount: number }` | Fallback | `src/components/videos/VideoDetailPage.jsx` |
| `POST` | `/videos/${id}/save` | Yes | Path: `id` | `{ saved: boolean }` | Fallback | `src/components/videos/VideoDetailPage.jsx` |
| `GET` | `/videos/${id}/comments` | Optional | Path: `id`, Query: `?limit=${limit}` | `{ comments: Array<object> }` | Fallback | `src/components/videos/VideoComments.jsx` |
| `POST` | `/videos/${id}/comments` | Yes | Path: `id`, Body: `{ text }` | `{ comment: object }` | Fallback | `src/components/videos/VideoComments.jsx` |
| `POST` | `/videos/comments/${id}/like` | Yes | Path: `id` | `{ liked: boolean, likeCount }` | Fallback | `src/components/videos/VideoComments.jsx` |
| `GET` | `/videos/${id}/recommended` | Optional | Path: `id`, Query: `?limit=10` | `{ recommendations: Array<object> }` | Fallback | `src/components/videos/RecommendedVideos.jsx` |

### Domain 6: Direct Messaging (REST Fallbacks)
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/direct/inbox` | Yes | Query: `?since=${timestamp}` | `{ conversations: Array<object>, unreadTotal: number }` | Fallback | `src/views/DM.jsx`, `src/components/direct/FloatingMessageDock.jsx` |
| `GET` | `/direct/requests` | Yes | None | `{ requests: Array<object> }` | Fallback | `src/views/DM.jsx` |
| `GET` | `/direct/conversations/${id}` | Yes | Path: `id`, Query: `?limit=50&before=${c}` | `{ messages: Array<object>, participant: object }` | Fallback | `src/views/DM.jsx` |
| `POST` | `/direct/conversations/${id}/messages` | Yes | Path: `id`, Body: `{ content, media_url, ... }` | `{ message: object }` | Fallback | `src/views/DM.jsx` |
| `POST` | `/direct/start` | Yes | Body: `{ recipientId, message }` | `{ conversation: object }` | Fallback | `src/views/DM.jsx` |
| `POST` | `/direct/requests/${id}/respond` | Yes | Path: `id`, Body: `{ action: 'accept'|'reject' }` | `{ status: string }` | Fallback | `src/views/DM.jsx` |
| `DELETE` | `/direct/conversations/${id}` | Yes | Path: `id` | `{ success: true }` | Fallback | `src/views/DM.jsx` |

### Domain 7: Notifications & Realtime
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/notifications` | Yes | Query: `?page=${p}&limit=${l}` | `{ notifications: Array<object>, unreadCount: number }` | Active | `src/views/Notifications.jsx` |
| `POST` | `/notifications/${id}/read` | Yes | Path: `id` | `{ success: true }` | Active | `src/views/Notifications.jsx` |
| `POST` | `/notifications/read-all` | Yes | Body: `{}` | `{ success: true }` | Active | `src/views/Notifications.jsx` |
| `GET` | `/notifications/unread-count` | Yes | None | `{ count: number }` | Active | `src/context/NotificationContext.jsx`, `src/components/layout/Navbar.jsx` |
| `GET` | `/notifications/stream` | Yes | SSE stream | `event: notification\ndata: {...}` | Active | `src/context/NotificationContext.jsx` |
| `GET` | `/notifications/settings` | Yes | None | `{ email_notifications, push_notifications, ... }` | Active | `src/views/Settings.jsx` |
| `PATCH` | `/notifications/settings` | Yes | Body: `{ ...settings }` | `{ success: true, settings: object }` | Active | `src/views/Settings.jsx` |

### Domain 8: Search, Explore & Trending
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/search` | Optional | Query: `?q=${q}&limit=20` | `{ posts, users, tags }` | Fallback | `src/views/SearchPage.jsx` |
| `GET` | `/search/suggestions` | Optional | Query: `?q=${q}` | `{ suggestions: string[] }` | Fallback | `src/views/SearchPage.jsx` |
| `GET` | `/explore` | Optional | Query: `?page=${p}` | `{ explorePosts: Array<object> }` | Fallback | `src/views/Explore.jsx` |
| `GET` | `/trending` | Optional | None | `{ trendingTags: Array<{ tag, count }> }` | Active | `src/views/Explore.jsx` |

### Domain 9: Notes, Colleges & Resources
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/notes` | Optional | Query: `?college=${c}&branch=${b}&semester=${s}` | `{ notes: Array<object> }` | Active | `app/notes/page.jsx` |
| `POST` | `/notes` | Yes | Body: `{ title, description, file_url, college_id, ... }` | `{ note: object }` | Active | `src/components/notes/UploadForm.jsx` |
| `GET` | `/notes/${id}` | Optional | Path: `id` | `{ note: object }` | Active | `app/notes/resource/[resourceSlug]/page.jsx` |
| `PUT` | `/notes/${id}` | Yes | Path: `id`, Body: updated note fields | `{ note: object }` | Active | `app/notes/resource/[resourceSlug]/edit/page.jsx` |
| `DELETE` | `/notes/${id}` | Yes | Path: `id` | `{ success: true }` | Active | `app/notes/resource/[resourceSlug]/page.jsx` |
| `GET` | `/colleges` | Optional | Query: `?search=${q}` | `{ colleges: Array<object> }` | Active | `app/notes/colleges/page.jsx` |
| `POST` | `/colleges` | Yes | Body: `{ name, location, code, authorization_proof }` | `{ college: object }` | Active | `app/notes/colleges/add/AddCollegeForm.jsx` |
| `GET` | `/colleges/${slug}` | Optional | Path: `slug` | `{ college: object, stats: object }` | Active | `app/notes/colleges/[collegeSlug]/CollegeHubClient.jsx` |
| `GET` | `/colleges/${slug}/resources` | Optional | Path: `slug`, Query: `?branch=${b}` | `{ resources: Array<object> }` | Active | `app/notes/colleges/[collegeSlug]/CollegeHubClient.jsx` |

### Domain 10: Saved Items & Containers
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/containers` | Yes | None | `{ containers: Array<object> }` | Active | `src/components/saved/SavedHub.jsx`, `src/context/SaveToContainerContext.jsx` |
| `POST` | `/containers` | Yes | Body: `{ title, description, is_private }` | `{ container: object }` | Active | `src/components/saved/SavedHub.jsx` |
| `GET` | `/containers/${id}` | Yes | Path: `id` | `{ container: object, items: Array<object> }` | Active | `src/components/saved/SavedHub.jsx` |
| `POST` | `/containers/${id}/items` | Yes | Path: `id`, Body: `{ item_id, item_type }` | `{ success: true }` | Active | `src/context/SaveToContainerContext.jsx` |
| `DELETE` | `/containers/${id}/items/${itemId}` | Yes | Path: `id`, `itemId` | `{ success: true }` | Active | `src/components/saved/SavedHub.jsx` |
| `DELETE` | `/containers/${id}` | Yes | Path: `id` | `{ success: true }` | Active | `src/components/saved/SavedHub.jsx` |

### Domain 11: Support, Standing & Reports
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/support/claims` | Yes | None | `{ claims: Array<object> }` | Active | `src/views/SupportStanding.jsx` |
| `POST` | `/support/claims` | Yes | Body: `{ type, description, evidence_urls }` | `{ claim: object }` | Active | `src/views/SupportStanding.jsx` |
| `GET` | `/support/standing` | Yes | None | `{ standing: 'good'|'warning'|'suspended', strike_count }` | Active | `src/views/SupportStanding.jsx` |
| `POST` | `/reports` | Yes | Body: `{ target_id, target_type, reason, details }` | `{ success: true, report_id: string }` | Active | `src/components/ui/ReportModal.jsx` |

### Domain 12: Career & Opportunities
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/career/positions` | Optional | Query: `?type=${t}` | `{ positions: Array<object> }` | Active | `app/career/page.jsx` |
| `GET` | `/career/positions/${id}` | Optional | Path: `id` | `{ position: object }` | Active | `app/career/[positionId]/page.jsx` |
| `POST` | `/career/applications` | Optional | Body: `{ position_id, fullName, email, resume_url, portfolio }` | `{ application: object }` | Active | `app/career/[positionId]/page.jsx` |

### Domain 13: Media & Uploads
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `POST` | `/upload/media` | Yes | Body: FormData `{ file, type }` | `{ url: string, key: string, media_type: string }` | Active | `src/views/NewPost.jsx`, `src/views/Settings.jsx` |
| `POST` | `/upload/avatar` | Yes | Body: FormData `{ file }` | `{ avatar_url: string }` | Active | `src/views/Settings.jsx` |
| `POST` | `/upload/story` | Yes | Body: FormData `{ file, duration }` | `{ url: string, duration: number }` | Active | `src/components/stories/CreateStoryModal.jsx` |
| `POST` | `/api/upload/media` | Yes | Internal Next.js proxy route; Body: FormData `{ file, resource_type }` | `{ url: string, original_filename: string }` | Active | `src/components/notes/UploadForm.jsx`, `src/components/direct/modals/MediaAttachmentModal.jsx` |

### Domain 14: Creator Dashboard & Analytics
| Method | Route / Path | Auth | Parameters / Body | Response Structure | Status | Files Using Endpoint |
|---|---|---|---|---|---|---|
| `GET` | `/creator/analytics` | Yes | Query: `?timeframe=30d` | `{ impressions, engagement, top_posts, follower_growth }` | Active | `src/views/CreatorDashboard.jsx` |
| `GET` | `/creator/monetization` | Yes | None | `{ balance, pending_payout, payout_history }` | Active | `src/views/CreatorDashboard.jsx` |
| `POST` | `/creator/payout-request` | Yes | Body: `{ amount, method }` | `{ success: true, payout_id }` | Active | `src/views/CreatorDashboard.jsx` |

### Domain 15: Internal Next.js App Router API Routes
These 26 route files exist within the `app/api/` folder of the Next.js project. Several act as server-side proxies to backend services, while others provide internal utility functions.

| Route File | HTTP Methods | Purpose / Backend Forwarding Target |
|---|---|---|
| `app/api/upload/media/route.js` | `POST` | Validates MIME types (PDF, images, raw) and proxies to `${backendUrl}/upload/media` with cookie forward |
| `app/api/auth/logout/route.js` | `POST` | Clears session cookies on Next.js server side |
| `app/api/download/[noteId]/route.js` | `GET` | Validates note download permissions and redirects to CloudFront/S3 or Google Drive |
| `app/api/meta/preview/route.js` | `GET` | Fetches OpenGraph and favicon metadata for external link unfurling |
| `app/api/notes/[noteId]/audit/route.js` | `GET`, `POST` | Logs and retrieves audit history for college notes |
| `app/api/notes/[noteId]/view/route.js` | `POST` | Increments view count for notes |
| `app/api/notes/[noteId]/reaction/route.js` | `POST` | Records like/dislike/helpful reactions on study notes |
| `app/api/notes/reports/route.js` | `POST` | Submits copyright/DMCA or quality reports against notes |
| `app/api/search/suggestions/route.js` | `GET` | Internal query autocomplete proxy |


---

## 4. Complete GraphQL Endpoint & Operation Inventory

### 4.1 GraphQL Transport Architecture
FocusGram features a custom typed GraphQL client layer implemented in `src/api/graphql.js`. Rather than pulling in the heavy Apollo Client library on web, it builds directly on top of the configured Axios instance (`src/api/axios.js`).

- **GraphQL Endpoint Path:** `/graphql` (appended to the base API URL, e.g. `http://localhost:3001/api/graphql` or production API base).
- **HTTP Method:** `POST`
- **Transport Request Payload:** `{ query: string, variables: object }`
- **Required Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <token>` (injected by Axios request interceptor from `localStorage.getItem('cpa_access_token')`)
  - `Cookie: cpa_token=...` (transmitted cross-origin via `withCredentials: true`)
- **Execution Function:** `fetchGraphQL(query, variables = {})`
- **Feature Flag Control:** `isGraphQLEnabled()` reads `process.env.NEXT_PUBLIC_ENABLE_GRAPHQL`. If set to `'false'` or `'0'`, `fetchGraphQL` immediately throws `GRAPHQL_DISABLED` error without network dispatch, triggering instant REST fallback.
- **Structured Fallback Logger:** `logGraphQLFallback({ feature, operation, error, fallbackEndpoint })` categorizes errors (`GRAPHQL_DISABLED_FLAG`, `NETWORK_ERROR`, `AUTH_ERROR`, `GRAPHQL_ERROR`, `SERVER_ERROR`, `SCHEMA_ERROR`) and records fallback telemetry.

### 4.2 GraphQL Operations Summary Table

| Operation Name | Type | Constant Name in `src/api/graphql.js` | Variables | Primary Calling Views / Components | REST Fallback Endpoint |
|---|---|---|---|---|---|
| `GetFeed` | Query | `FEED_QUERY` | `$first: Int`, `$after: String`, `$filter: PostFilterInput` | `src/views/Feed.jsx`, `src/views/Social.jsx` | `GET /posts` |
| `GetPostById` | Query | `GET_POST_BY_ID_QUERY` | `$id: ID!` | `src/views/PostDetail.jsx` | `GET /posts/:id` |
| `GetPostBySlug` | Query | `GET_POST_BY_SLUG_QUERY` | `$slug: String!` | `src/views/PostDetail.jsx` | `GET /posts?slug=:slug` |
| `GetStories` | Query | `STORIES_QUERY` | None | `src/components/stories/StoryBar.jsx` | `GET /stories` |
| `SearchExplore` | Query | `SEARCH_QUERY` | `$query: String!`, `$limit: Int`, `$offset: Int` | `src/views/SearchPage.jsx`, `src/views/Explore.jsx` | `GET /search` |
| `SearchSection` | Query | `SEARCH_SECTION_QUERY` | `$query: String!`, `$type: SearchSectionType!`, `$limit: Int`, `$offset: Int` | `src/views/SearchPage.jsx` | `GET /search?type=:type` |
| `SearchSuggestions` | Query | `SEARCH_SUGGESTIONS_QUERY` | `$query: String!` | `src/views/SearchPage.jsx` | `GET /search/suggestions` |
| `SearchCreators` | Query | `SEARCH_CREATORS_QUERY` | `$query: String`, `$accountType: AccountType`, `$limit: Int` | `src/views/SearchPage.jsx`, `src/views/Explore.jsx` | `GET /users/search` |
| `GetShorts` | Query | `SHORTS_QUERY` | `$category: String`, `$first: Int`, `$after: String` | `src/views/ShortsPage.jsx`, `src/components/videos/VideoShortsRow.jsx` | `GET /shorts` |
| `GetVideos` | Query | `VIDEOS_QUERY` | `$filter: VideoFilterInput`, `$first: Int`, `$after: String` | `src/views/VideosPage.jsx` | `GET /videos` |
| `GetVideo` | Query | `VIDEO_QUERY` | `$id: ID!` | `src/views/VideoDetailPage.jsx` | `GET /videos/:id` |
| `GetRecommendedVideos` | Query | `RECOMMENDED_VIDEOS_QUERY` | `$videoId: ID`, `$category: String`, `$limit: Int` | `src/components/videos/RecommendedVideos.jsx` | `GET /videos/:id/recommended` |
| `GetVideoComments` | Query | `VIDEO_COMMENTS_QUERY` | `$videoId: ID!`, `$limit: Int`, `$offset: Int` | `src/components/videos/VideoComments.jsx` | `GET /videos/:id/comments` |
| `GetPostComments` | Query | `POST_COMMENTS_QUERY` | `$postId: ID!`, `$first: Int`, `$after: String` | `src/components/ui/CommentSheet.jsx` | `GET /posts/:id/comments` |
| `DirectInbox` | Query | `DIRECT_INBOX_QUERY` | `$since: String` | `src/views/DM.jsx`, `src/components/direct/FloatingMessageDock.jsx` | `GET /direct/inbox` |
| `DirectRequests` | Query | `DIRECT_REQUESTS_QUERY` | None | `src/views/DM.jsx` | `GET /direct/requests` |
| `DirectConversation` | Query | `DIRECT_CONVERSATION_QUERY` | `$id: ID!`, `$after: String`, `$before: String`, `$limit: Int` | `src/views/DM.jsx` | `GET /direct/conversations/:id` |
| `ToggleVideoLike` | Mutation | `TOGGLE_VIDEO_LIKE_MUTATION` | `$id: ID!` | `src/components/videos/VideoDetailPage.jsx` | `POST /videos/:id/like` |
| `ToggleVideoSave` | Mutation | `TOGGLE_VIDEO_SAVE_MUTATION` | `$id: ID!` | `src/components/videos/VideoDetailPage.jsx` | `POST /videos/:id/save` |
| `AddVideoComment` | Mutation | `ADD_VIDEO_COMMENT_MUTATION` | `$videoId: ID!`, `$input: VideoCommentInput!` | `src/components/videos/VideoComments.jsx` | `POST /videos/:id/comments` |
| `ToggleVideoCommentLike` | Mutation | `TOGGLE_VIDEO_COMMENT_LIKE_MUTATION` | `$commentId: ID!` | `src/components/videos/VideoComments.jsx` | `POST /videos/comments/:id/like` |
| `ClapPost` | Mutation | `CLAP_POST_MUTATION` | `$id: ID!` | `src/components/posts/PostCard.jsx` | `POST /posts/:id/clap` |
| `UnclapPost` | Mutation | `UNCLAP_POST_MUTATION` | `$id: ID!` | `src/components/posts/PostCard.jsx` | `DELETE /posts/:id/clap` |
| `AddPostComment` | Mutation | `ADD_POST_COMMENT_MUTATION` | `$postId: ID!`, `$input: CommentInput!` | `src/components/ui/CommentSheet.jsx` | `POST /posts/:id/comments` |
| `DeletePostComment` | Mutation | `DELETE_POST_COMMENT_MUTATION` | `$postId: ID!`, `$commentId: ID!` | `src/components/ui/CommentSheet.jsx` | `DELETE /posts/:id/comments/:commentId` |
| `CreateStory` | Mutation | `CREATE_STORY_MUTATION` | `$input: CreateStoryInput!` | `src/components/stories/CreateStoryModal.jsx` | `POST /stories` |
| `DeleteStory` | Mutation | `DELETE_STORY_MUTATION` | `$id: ID!` | `src/components/stories/StoryModal.jsx` | `DELETE /stories/:id` |
| `SendDirectMessage` | Mutation | `SEND_DIRECT_MESSAGE_MUTATION` | `$conversationId: ID!`, `$input: SendMessageInput!` | `src/views/DM.jsx` | `POST /direct/conversations/:id/messages` |
| `StartDirectMessage` | Mutation | `START_DIRECT_MESSAGE_MUTATION` | `$input: StartDirectMessageInput!` | `src/views/DM.jsx` | `POST /direct/start` |
| `RespondMessageRequest` | Mutation | `RESPOND_MESSAGE_REQUEST_MUTATION` | `$requestId: ID!`, `$status: RequestStatus!` | `src/views/DM.jsx` | `POST /direct/requests/:id/respond` |
| `DeleteDirectConversation` | Mutation | `DELETE_DIRECT_CONVERSATION_MUTATION` | `$conversationId: ID!` | `src/views/DM.jsx` | `DELETE /direct/conversations/:id` |

---

## 5. Detailed GraphQL Queries (17 Operations)

### 5.1 `GetFeed` (`FEED_QUERY`)
- **Document Definition:**
  ```graphql
  query GetFeed($first: Int, $after: String, $filter: PostFilterInput) {
    feed(first: $first, after: $after, filter: $filter) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        cursor
        node {
          id
          caption
          slug
          viewCount
          clapCount
          createdAt
          updatedAt
          mediaUrls
          author {
            id
            username
            displayName
            avatarUrl
            accountType
            isVerified
            isFollowing
          }
          viewerContext {
            hasClapped
            hasSaved
          }
        }
      }
    }
  }
  ```
- **Variables:** `first` (Int), `after` (String cursor), `filter` (`PostFilterInput` object: `{ tag?: string, college?: string }`).
- **Response Shape:** `{ feed: { pageInfo: { hasNextPage, endCursor }, edges: Array<{ cursor, node }> } }`.
- **Normalization:** Wrapped by `normalizeGraphQLPost()` to map camelCase fields (`displayName`, `avatarUrl`, `hasClapped`) to component properties (`user.name`, `avatar_url`, `user_has_clapped`).
- **Callers:** `src/views/Feed.jsx`, `src/views/Social.jsx`.
- **Error Handling:** Try/catch fallback to `GET /posts?page=1&limit=10`.

### 5.2 `GetPostById` (`GET_POST_BY_ID_QUERY`)
- **Document Definition:**
  ```graphql
  query GetPostById($id: ID!) {
    post(id: $id) {
      id
      caption
      slug
      viewCount
      clapCount
      createdAt
      mediaUrls
      author {
        id
        username
        displayName
        avatarUrl
        isVerified
      }
      viewerContext {
        hasClapped
        hasSaved
      }
    }
  }
  ```
- **Variables:** `id` (ID!).
- **Response Shape:** `{ post: PostNode }`.
- **Callers:** `src/views/PostDetail.jsx`.
- **Error Handling:** Try/catch fallback to `GET /posts/:id`.

### 5.3 `GetPostBySlug` (`GET_POST_BY_SLUG_QUERY`)
- **Document Definition:**
  ```graphql
  query GetPostBySlug($slug: String!) {
    postBySlug(slug: $slug) {
      id
      caption
      slug
      viewCount
      clapCount
      createdAt
      mediaUrls
      author {
        id
        username
        displayName
        avatarUrl
        isVerified
      }
      viewerContext {
        hasClapped
        hasSaved
      }
    }
  }
  ```
- **Variables:** `slug` (String!).
- **Response Shape:** `{ postBySlug: PostNode }`.
- **Callers:** `src/views/PostDetail.jsx`.
- **Error Handling:** Try/catch fallback to `GET /posts?slug=:slug`.

### 5.4 `GetStories` (`STORIES_QUERY`)
- **Document Definition:**
  ```graphql
  query GetStories {
    stories {
      id
      mediaUrl
      caption
      duration
      createdAt
      expiresAt
      author {
        id
        username
        displayName
        avatarUrl
      }
      hasViewed
    }
  }
  ```
- **Variables:** None.
- **Response Shape:** `{ stories: Array<StoryNode> }`.
- **Callers:** `src/components/stories/StoryBar.jsx`.
- **Error Handling:** Fallback to `GET /stories`.

### 5.5 `SearchExplore` (`SEARCH_QUERY`)
- **Document Definition:**
  ```graphql
  query SearchExplore($query: String!, $limit: Int, $offset: Int) {
    search(query: $query, limit: $limit, offset: $offset) {
      posts {
        id
        caption
        mediaUrls
        clapCount
      }
      users {
        id
        username
        displayName
        avatarUrl
        isVerified
      }
      tags {
        name
        count
      }
    }
  }
  ```
- **Variables:** `query` (String!), `limit` (Int), `offset` (Int).
- **Callers:** `src/views/SearchPage.jsx`, `src/views/Explore.jsx`.
- **Error Handling:** Fallback to `GET /search?q=:query`.

### 5.6 `SearchSection` (`SEARCH_SECTION_QUERY`)
- **Variables:** `query` (String!), `type` (`SearchSectionType!`: `POSTS` | `CREATORS` | `TAGS`), `limit` (Int), `offset` (Int).
- **Callers:** `src/views/SearchPage.jsx`.
- **Error Handling:** Fallback to `GET /search?q=:query&type=:type`.

### 5.7 `SearchSuggestions` (`SEARCH_SUGGESTIONS_QUERY`)
- **Variables:** `query` (String!).
- **Response Shape:** `{ searchSuggestions: string[] }`.
- **Callers:** `src/views/SearchPage.jsx`.
- **Error Handling:** Fallback to `GET /search/suggestions?q=:query`.

### 5.8 `SearchCreators` (`SEARCH_CREATORS_QUERY`)
- **Variables:** `query` (String), `accountType` (`AccountType`: `STUDENT` | `PROFESSIONAL` | `CREATOR`), `limit` (Int).
- **Response Shape:** `{ searchCreators: Array<UserNode> }`.
- **Callers:** `src/views/SearchPage.jsx`, `src/views/Explore.jsx`.
- **Error Handling:** Fallback to `GET /users/search`.

### 5.9 `GetShorts` (`SHORTS_QUERY`)
- **Document Definition:**
  ```graphql
  query GetShorts($category: String, $first: Int, $after: String) {
    shorts(category: $category, first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        cursor
        node {
          id
          title
          videoUrl
          thumbnailUrl
          duration
          likeCount
          commentCount
          creator {
            id
            username
            displayName
            avatarUrl
          }
          viewerContext {
            isLiked
            isSaved
          }
        }
      }
    }
  }
  ```
- **Variables:** `category` (String), `first` (Int), `after` (String cursor).
- **Callers:** `src/views/ShortsPage.jsx`, `src/components/videos/VideoShortsRow.jsx`.
- **Error Handling:** Fallback to `GET /shorts`.

### 5.10 `GetVideos` (`VIDEOS_QUERY`)
- **Variables:** `filter` (`VideoFilterInput`), `first` (Int), `after` (String).
- **Callers:** `src/views/VideosPage.jsx`.
- **Error Handling:** Fallback to `GET /videos`.

### 5.11 `GetVideo` (`VIDEO_QUERY`)
- **Variables:** `id` (ID!).
- **Response Shape:** `{ video: VideoNode }`.
- **Callers:** `src/views/VideoDetailPage.jsx`.
- **Error Handling:** Fallback to `GET /videos/:id`.

### 5.12 `GetRecommendedVideos` (`RECOMMENDED_VIDEOS_QUERY`)
- **Variables:** `videoId` (ID), `category` (String), `limit` (Int).
- **Callers:** `src/components/videos/RecommendedVideos.jsx`.
- **Error Handling:** Fallback to `GET /videos/:id/recommended`.

### 5.13 `GetVideoComments` (`VIDEO_COMMENTS_QUERY`)
- **Variables:** `videoId` (ID!), `limit` (Int), `offset` (Int).
- **Callers:** `src/components/videos/VideoComments.jsx`.
- **Error Handling:** Fallback to `GET /videos/:id/comments`.

### 5.14 `GetPostComments` (`POST_COMMENTS_QUERY`)
- **Document Definition:**
  ```graphql
  query GetPostComments($postId: ID!, $first: Int, $after: String) {
    postComments(postId: $postId, first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        cursor
        node {
          id
          text
          createdAt
          author {
            id
            username
            displayName
            avatarUrl
          }
        }
      }
    }
  }
  ```
- **Variables:** `postId` (ID!), `first` (Int), `after` (String).
- **Callers:** `src/components/ui/CommentSheet.jsx`.
- **Error Handling:** Fallback to `GET /posts/:id/comments`.

### 5.15 `DirectInbox` (`DIRECT_INBOX_QUERY`)
- **Document Definition:**
  ```graphql
  query DirectInbox($since: String) {
    directInbox(since: $since) {
      unreadTotal
      conversations {
        id
        updatedAt
        lastMessage {
          id
          text
          senderId
          createdAt
        }
        participant {
          id
          username
          displayName
          avatarUrl
          isOnline
        }
      }
    }
  }
  ```
- **Variables:** `since` (String timestamp).
- **Callers:** `src/views/DM.jsx`, `src/components/direct/FloatingMessageDock.jsx`.
- **Error Handling:** Fallback to `GET /direct/inbox`.

### 5.16 `DirectRequests` (`DIRECT_REQUESTS_QUERY`)
- **Variables:** None.
- **Callers:** `src/views/DM.jsx`.
- **Error Handling:** Fallback to `GET /direct/requests`.

### 5.17 `DirectConversation` (`DIRECT_CONVERSATION_QUERY`)
- **Variables:** `id` (ID!), `after` (String), `before` (String), `limit` (Int).
- **Callers:** `src/views/DM.jsx`.
- **Error Handling:** Fallback to `GET /direct/conversations/:id`.

---

## 6. Detailed GraphQL Mutations (14 Operations)

### 6.1 `ToggleVideoLike` (`TOGGLE_VIDEO_LIKE_MUTATION`)
- **Document:** `mutation ToggleVideoLike($id: ID!) { toggleVideoLike(id: $id) { id isLiked likeCount } }`
- **Variables:** `id` (ID!)
- **Caller:** `src/components/videos/VideoDetailPage.jsx`
- **Fallback:** `POST /videos/:id/like`

### 6.2 `ToggleVideoSave` (`TOGGLE_VIDEO_SAVE_MUTATION`)
- **Document:** `mutation ToggleVideoSave($id: ID!) { toggleVideoSave(id: $id) { id isSaved } }`
- **Variables:** `id` (ID!)
- **Caller:** `src/components/videos/VideoDetailPage.jsx`
- **Fallback:** `POST /videos/:id/save`

### 6.3 `AddVideoComment` (`ADD_VIDEO_COMMENT_MUTATION`)
- **Document:** `mutation AddVideoComment($videoId: ID!, $input: VideoCommentInput!) { addVideoComment(videoId: $videoId, input: $input) { id text createdAt author { id username displayName avatarUrl } } }`
- **Variables:** `videoId` (ID!), `input` (`VideoCommentInput!`: `{ text: String! }`)
- **Caller:** `src/components/videos/VideoComments.jsx`
- **Fallback:** `POST /videos/:id/comments`

### 6.4 `ToggleVideoCommentLike` (`TOGGLE_VIDEO_COMMENT_LIKE_MUTATION`)
- **Document:** `mutation ToggleVideoCommentLike($commentId: ID!) { toggleVideoCommentLike(commentId: $commentId) { id isLiked likeCount } }`
- **Variables:** `commentId` (ID!)
- **Caller:** `src/components/videos/VideoComments.jsx`
- **Fallback:** `POST /videos/comments/:id/like`

### 6.5 `ClapPost` (`CLAP_POST_MUTATION`)
- **Document:** `mutation ClapPost($id: ID!) { clapPost(id: $id) { id clapCount hasClapped } }`
- **Variables:** `id` (ID!)
- **Caller:** `src/components/posts/PostCard.jsx`
- **Fallback:** `POST /posts/:id/clap`

### 6.6 `UnclapPost` (`UNCLAP_POST_MUTATION`)
- **Document:** `mutation UnclapPost($id: ID!) { unclapPost(id: $id) { id clapCount hasClapped } }`
- **Variables:** `id` (ID!)
- **Caller:** `src/components/posts/PostCard.jsx`
- **Fallback:** `DELETE /posts/:id/clap`

### 6.7 `AddPostComment` (`ADD_POST_COMMENT_MUTATION`)
- **Document:** `mutation AddPostComment($postId: ID!, $input: CommentInput!) { addPostComment(postId: $postId, input: $input) { id text createdAt author { id username displayName avatarUrl } } }`
- **Variables:** `postId` (ID!), `input` (`CommentInput!`: `{ text: String!, parentId: ID }`)
- **Caller:** `src/components/ui/CommentSheet.jsx`
- **Fallback:** `POST /posts/:id/comments`

### 6.8 `DeletePostComment` (`DELETE_POST_COMMENT_MUTATION`)
- **Document:** `mutation DeletePostComment($postId: ID!, $commentId: ID!) { deletePostComment(postId: $postId, commentId: $commentId) { success } }`
- **Variables:** `postId` (ID!), `commentId` (ID!)
- **Caller:** `src/components/ui/CommentSheet.jsx`
- **Fallback:** `DELETE /posts/:id/comments/:commentId`

### 6.9 `CreateStory` (`CREATE_STORY_MUTATION`)
- **Document:** `mutation CreateStory($input: CreateStoryInput!) { createStory(input: $input) { id mediaUrl caption duration createdAt expiresAt } }`
- **Variables:** `input` (`CreateStoryInput!`: `{ mediaUrl: String!, caption: String, duration: Int }`)
- **Caller:** `src/components/stories/CreateStoryModal.jsx`
- **Fallback:** `POST /stories`

### 6.10 `DeleteStory` (`DELETE_STORY_MUTATION`)
- **Document:** `mutation DeleteStory($id: ID!) { deleteStory(id: $id) { success } }`
- **Variables:** `id` (ID!)
- **Caller:** `src/components/stories/StoryModal.jsx`
- **Fallback:** `DELETE /stories/:id`

### 6.11 `SendDirectMessage` (`SEND_DIRECT_MESSAGE_MUTATION`)
- **Document:** `mutation SendDirectMessage($conversationId: ID!, $input: SendMessageInput!) { sendDirectMessage(conversationId: $conversationId, input: $input) { id conversationId text mediaUrl createdAt sender { id username } } }`
- **Variables:** `conversationId` (ID!), `input` (`SendMessageInput!`: `{ text: String, mediaUrl: String }`)
- **Caller:** `src/views/DM.jsx`
- **Fallback:** `POST /direct/conversations/:id/messages`

### 6.12 `StartDirectMessage` (`START_DIRECT_MESSAGE_MUTATION`)
- **Document:** `mutation StartDirectMessage($input: StartDirectMessageInput!) { startDirectMessage(input: $input) { id participant { id username displayName avatarUrl } } }`
- **Variables:** `input` (`StartDirectMessageInput!`: `{ recipientId: ID!, text: String }`)
- **Caller:** `src/views/DM.jsx`
- **Fallback:** `POST /direct/start`

### 6.13 `RespondMessageRequest` (`RESPOND_MESSAGE_REQUEST_MUTATION`)
- **Document:** `mutation RespondMessageRequest($requestId: ID!, $status: RequestStatus!) { respondMessageRequest(requestId: $requestId, status: $status) { success conversationId } }`
- **Variables:** `requestId` (ID!), `status` (`RequestStatus!`: `ACCEPTED` | `REJECTED`)
- **Caller:** `src/views/DM.jsx`
- **Fallback:** `POST /direct/requests/:id/respond`

### 6.14 `DeleteDirectConversation` (`DELETE_DIRECT_CONVERSATION_MUTATION`)
- **Document:** `mutation DeleteDirectConversation($conversationId: ID!) { deleteDirectConversation(conversationId: $conversationId) { success } }`
- **Variables:** `conversationId` (ID!)
- **Caller:** `src/views/DM.jsx`
- **Fallback:** `DELETE /direct/conversations/:id`

---

## 7. GraphQL Subscriptions

### 7.1 Status: None Found (0 Discovered)
**Explicit Finding:** There are **zero (0)** GraphQL subscriptions defined in the FocusGram codebase.
- No Apollo WebSocket Link (`GraphQLWsLink` or `SubscriptionsTransportWs`) exists.
- No `subscription` operations exist in `src/api/graphql.js` or any other client file.

### 7.2 Alternative Real-Time Mechanisms Used by Client
The web client handles real-time and streaming updates using two dedicated patterns:
1. **Server-Sent Events (SSE):**
   - The notification system connects to `GET /notifications/stream` via native `EventSource` in `src/context/NotificationContext.jsx`.
   - Listens for `event: notification` payloads to increment badge counters in real time.
2. **Delta Polling:**
   - Direct messaging (`src/views/DM.jsx`) and Floating Message Dock (`src/components/direct/FloatingMessageDock.jsx`) poll `DirectInbox` or `GET /direct/inbox` using a timestamp cursor (`?since=${timestamp}`).
   - Unread notification badges poll `GET /notifications/unread-count` periodically.


---

## 8. Authentication Flow

The FocusGram authentication system is 100% REST-based on the client. It supports email/password authentication, multi-factor authentication (MFA/TOTP), backup recovery codes, multi-step onboarding, email OTP verification, password reset, and OAuth redirects.

```
+---------------------------------------------------------------------------------------+
|                                FOCUSGRAM AUTH LIFECYCLE                               |
+---------------------------------------------------------------------------------------+
  REGISTRATION:
    POST /auth/register/start       --> Send verification OTP to email
    POST /auth/verify-email-otp     --> Verify 6-digit OTP
    PATCH /auth/register/identity   --> Set username, fullName, password
    PATCH /auth/register/profile    --> Upload avatar, bio, location
    PATCH /auth/register/account-type -> Set 'student' | 'professional' | 'creator'
    PATCH /auth/register/interests  --> Save interest tags
    POST /auth/register/complete    --> Issue access_token & set cpa_token cookie

  LOGIN & MFA:
    POST /auth/login { email, password }
      ├── Status 200: returns { access_token, user } -> save to localStorage & cookie
      └── Status 200 (mfa_required: true): prompt TwoFactorModal -> verify TOTP or backup code

  OAUTH:
    User clicks Google / GitHub -> buildOAuthUrl(provider) -> GET /auth/google?origin=...
    Backend completes OAuth handshake -> sets cpa_token cookie -> redirects to /feed

  PASSWORD RECOVERY:
    POST /auth/forgot-password      --> Sends reset OTP / link to email
    POST /auth/verify-otp           --> Returns reset_token
    GET /auth/verify-reset-token    --> Verifies link validity (?token=...)
    POST /auth/reset-password       --> Sets new password
```

### 8.1 Registration Lifecycle
The registration flow is orchestrated in `src/views/auth/RegisterFlow.jsx` through a sequence of granular REST calls:
1. **Initiate (`POST /auth/register/start`):** Submits user email. Backend issues a 6-digit one-time code.
2. **Email OTP Verification (`POST /auth/verify-email-otp`):** Submits `{ email, otp }`.
3. **Resend OTP (`POST /auth/resend-verification`):** Triggered if user requests a new code.
4. **Username Check (`GET /auth/register/username-available?username=...`):** Real-time debounce check during profile creation.
5. **Identity Step (`PATCH /auth/register/identity`):** Sets `{ username, fullName, password }`.
6. **Profile Customization (`PATCH /auth/register/profile`):** Submits FormData with profile image, bio, location.
7. **Account Type Selection (`PATCH /auth/register/account-type`):** Assigns account classification (`student`, `professional`, `creator`).
8. **Interest Selection (`PATCH /auth/register/interests`):** Submits array of selected interest tags.
9. **Minor / Parental Consent (`POST /auth/register/parental-consent`):** Triggered if user age is under 18, submitting `{ guardianEmail, minorAge }`.
10. **Finalization (`POST /auth/register/complete`):** Returns the final session `{ access_token, user }`.

### 8.2 Login & Multi-Factor Authentication (MFA)
Implemented in `src/views/auth/Login.jsx` and `src/components/auth/TwoFactorModal.jsx`:
- User submits `{ email, password }` to `POST /auth/login`.
- If standard credentials match, response returns `{ access_token, user }`.
- If MFA is enabled on the account, response returns `{ mfa_required: true, factor_id: "..." }`. The login view halts navigation and presents `TwoFactorModal`.
- TOTP codes are verified via Supabase MFA client (`supabase.auth.mfa.challenge` and `verify`) or backup codes via `POST /auth/mfa/verify-backup-code`.
- On verification, access token is persisted and user navigates to stored redirect target or `/feed`.

### 8.3 OAuth Redirect Lifecycle (Google & GitHub)
Implemented in `src/utils/navigation.js` via `buildOAuthUrl(provider, searchOrPath)`:
- Web constructs: `${baseApiUrl}/auth/${provider}?origin=${origin}&redirect=${next}`.
- Web redirects browser to this endpoint. Backend handles authorization with provider, sets `cpa_token` HTTP-only cookie, and redirects user back to the application.
- **Android Implication:** Android native cannot use browser redirect without custom tab / Chrome Custom Tabs and custom URL scheme deep link handling (e.g. `focusgram://oauth/callback`).

### 8.4 Password Reset & Recovery
- Initiated in `src/views/auth/ForgotPassword.jsx` by calling `POST /auth/forgot-password`.
- User enters OTP in `src/views/auth/RecoveryFlow.jsx` via `POST /auth/verify-otp` to receive a `reset_token`.
- Or user clicks link containing `?token=...` in `src/views/auth/ResetPassword.jsx`, verified via `GET /auth/verify-reset-token?token=...`.
- New password is submitted to `POST /auth/reset-password` with `{ token, password, confirmPassword }`.

### 8.5 Logout Flow
- `POST /auth/logout` called via `src/context/AuthContext.jsx`.
- In Next.js pages, `FETCH /api/auth/logout` is also called to clear server cookies.
- Bulk logout from all sessions: `POST /auth/logout-all` in `src/views/Settings.jsx`.
- Client strips `cpa_access_token` and `cpa_refresh_token` from `localStorage` and resets Authorization headers.

---

## 9. Token Lifecycle

### 9.1 Storage Mechanisms
- **Access Token:** Stored in browser `localStorage` under key `cpa_access_token`.
- **Session / Refresh Cookie:** Transmitted as an HTTP-only cookie named `cpa_token` sent automatically on requests via `withCredentials: true`.
- **Security Assessment:** Storing access tokens in unencrypted `localStorage` on web is susceptible to XSS. For Android, tokens **must never** be stored in standard `SharedPreferences`; Android must use `EncryptedSharedPreferences` backed by the Android Keystore.

### 9.2 Request Interceptor Injection
In `src/api/axios.js`:
```javascript
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('cpa_access_token');
    if (token && !config.headers['Authorization']) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return config;
});
```

### 9.3 401 Automatic Token Refresh & Concurrency Mutex
The response interceptor in `src/api/axios.js` implements a resilient token refresh mutex with request queueing:
1. When any request encounters HTTP 401:
   - Verifies the URL is not an explicit auth endpoint (`/auth/login`, `/auth/register`, `/auth/verify-otp`, `/auth/me`, `/auth/refresh`, `/career/positions`).
   - Checks if a refresh is already in progress (`isRefreshing`).
   - If `isRefreshing === true`, pushes the failed request promise into `failedQueue`.
   - If `isRefreshing === false`, sets `isRefreshing = true` and calls `POST /auth/refresh`.
2. On successful refresh:
   - Extracts `newAccessToken = refreshRes.data?.access_token`.
   - Updates `localStorage.setItem('cpa_access_token', newAccessToken)`.
   - Sets `api.defaults.headers.common['Authorization'] = Bearer ${newAccessToken}`.
   - Retries the original failed request and resolves all queued requests in `failedQueue`.
3. On failed refresh:
   - Rejects all queued requests.
   - Removes `cpa_access_token` and `cpa_refresh_token` from `localStorage`.
   - Clears default Authorization header.
   - If user is on a protected route (`/feed`, `/direct`, `/settings`, etc.), redirects to `/login?reason=session_expired`.

### 9.4 Token Rotation Analysis & Android Gap
- **Backend Behavior:** `POST /auth/refresh` returns `{ access_token: string }` and refreshes the HTTP-only cookie `cpa_token`.
- **Client Behavior:** Web client does not receive or persist a separate refresh token string in JSON; it relies on the browser automatically managing the `cpa_token` cookie.
- **Android Integration Requirement:** Android OkHttp clients do not automatically handle cross-domain cookies unless configured with a persistent `CookieJar`. Alternatively, the backend team must ensure `POST /auth/refresh` accepts and returns an explicit `refresh_token` string in the JSON payload for native clients.

### 9.5 Multi-Device & Session Management
FocusGram provides session tracking in `src/views/Settings.jsx`:
- `GET /auth/devices`: Returns active device sessions `{ id, user_agent, ip, last_active, is_current }`.
- `DELETE /auth/devices/:id`: Revokes a specific device session.
- `GET /auth/sessions`: Returns active browser sessions.
- `DELETE /auth/sessions/:id`: Terminates a specific browser session.
- `POST /auth/logout-all`: Revokes all active sessions across all devices simultaneously.

---

## 10. Media / Upload Mechanisms

Four media upload mechanisms were identified across the codebase.

| Mechanism / Route | HTTP Method | Auth Required | Accepted Content Types | Request Format | Response Schema | Calling Files |
|---|---|---|---|---|---|---|
| `/upload/media` | `POST` | Yes | Images (`image/jpeg`, `image/png`, `image/webp`), Videos (`video/mp4`, `video/webm`), Raw documents | `multipart/form-data` with field `file` and `type` | `{ url: string, key: string, media_type: string, width?: number, height?: number }` | `src/views/NewPost.jsx`, `src/views/Settings.jsx` |
| `/upload/avatar` | `POST` | Yes | Images (`image/jpeg`, `image/png`, `image/webp`), max 5MB | `multipart/form-data` with field `file` | `{ avatar_url: string, user: object }` | `src/views/Settings.jsx` |
| `/upload/story` | `POST` | Yes | Images & short vertical video clips, max 15-30s | `multipart/form-data` with fields `file`, `duration` | `{ url: string, duration: number, media_type: string }` | `src/components/stories/CreateStoryModal.jsx` |
| `/api/upload/media` | `POST` | Yes | Images, PDFs (`application/pdf`), Word/PPT | Next.js server route proxy; enforces strict PDF MIME validation; forwards cookie to `${backendUrl}/upload/media` | `{ url: string, original_filename: string }` | `src/components/notes/UploadForm.jsx`, `src/components/direct/modals/MediaAttachmentModal.jsx` |

### 10.1 CDN & URL Resolution Logic
Media URLs returned by the backend may be relative paths (e.g. `/uploads/media/123.jpg`), S3 keys, or external URLs. In `src/utils/mediaUtils.js`, `resolveCdnUrl(url)` resolves paths:
- If string starts with `http://` or `https://`, returns unchanged.
- If relative path, prepends `NEXT_PUBLIC_CDN_BASE_URL` or `NEXT_PUBLIC_MEDIA_BASE_URL`.
- Defaults to placeholder asset if URL is null or empty.

---

## 11. REST → GraphQL Mapping

This table maps existing REST endpoints to their GraphQL counterparts, indicating which features have migrated, which are hybrid, and which remain REST-only.

| Feature Area | Legacy / Active REST Endpoint | Equivalent GraphQL Operation | Android Client Implementation Status | Notes / Migration Gap |
|---|---|---|---|---|
| **Social Feed** | `GET /posts` | `GetFeed` (`FEED_QUERY`) | **Migrated (GraphQL with REST Fallback)** | GraphQL provides cursor pagination (`first`, `after`, `pageInfo`); REST uses page/limit. |
| **Post Details** | `GET /posts/:id` | `GetPostById` (`GET_POST_BY_ID_QUERY`) | **Migrated (GraphQL with REST Fallback)** | Fully functional. |
| **Post Details (Slug)**| `GET /posts?slug=:slug` | `GetPostBySlug` (`GET_POST_BY_SLUG_QUERY`) | **Migrated (GraphQL with REST Fallback)** | Used for SEO slug navigation. |
| **Post Clap / Like** | `POST /posts/:id/clap` | `ClapPost` (`CLAP_POST_MUTATION`) | **Migrated (GraphQL with REST Fallback)** | GraphQL mutation claps; unclap uses `UnclapPost`. |
| **Post Unclap** | `DELETE /posts/:id/clap` | `UnclapPost` (`UNCLAP_POST_MUTATION`) | **Migrated (GraphQL with REST Fallback)** | Fully functional. |
| **Post Comments** | `GET /posts/:id/comments` | `GetPostComments` (`POST_COMMENTS_QUERY`) | **Migrated (GraphQL with REST Fallback)** | Cursor-based comments. |
| **Add Post Comment** | `POST /posts/:id/comments` | `AddPostComment` (`ADD_POST_COMMENT_MUTATION`) | **Migrated (GraphQL with REST Fallback)** | Fully functional. |
| **Delete Post Comment**| `DELETE /posts/:id/comments/:cid`| `DeletePostComment` (`DELETE_POST_COMMENT_MUTATION`) | **Migrated (GraphQL with REST Fallback)** | Fully functional. |
| **Stories List** | `GET /stories` | `GetStories` (`STORIES_QUERY`) | **Migrated (GraphQL with REST Fallback)** | Fully functional. |
| **Create Story** | `POST /stories` | `CreateStory` (`CREATE_STORY_MUTATION`) | **Migrated (GraphQL with REST Fallback)** | Uploads media via `/upload/story`, then creates story record. |
| **Delete Story** | `DELETE /stories/:id` | `DeleteStory` (`DELETE_STORY_MUTATION`) | **Migrated (GraphQL with REST Fallback)** | Fully functional. |
| **Videos Feed** | `GET /videos` | `GetVideos` (`VIDEOS_QUERY`) | **Migrated (GraphQL with REST Fallback)** | Filtered video feed. |
| **Single Video** | `GET /videos/:id` | `GetVideo` (`VIDEO_QUERY`) | **Migrated (GraphQL with REST Fallback)** | Detailed video metadata. |
| **Shorts Feed** | `GET /shorts` | `GetShorts` (`SHORTS_QUERY`) | **Migrated (GraphQL with REST Fallback)** | Vertical video feed. |
| **Video Like** | `POST /videos/:id/like` | `ToggleVideoLike` (`TOGGLE_VIDEO_LIKE_MUTATION`) | **Migrated (GraphQL with REST Fallback)** | Toggles like state. |
| **Video Save** | `POST /videos/:id/save` | `ToggleVideoSave` (`TOGGLE_VIDEO_SAVE_MUTATION`) | **Migrated (GraphQL with REST Fallback)** | Toggles bookmark state. |
| **Direct Inbox** | `GET /direct/inbox` | `DirectInbox` (`DIRECT_INBOX_QUERY`) | **Migrated (GraphQL with REST Fallback)** | Delta polling with `since`. |
| **Send DM** | `POST /direct/conversations/:id/messages` | `SendDirectMessage` (`SEND_DIRECT_MESSAGE_MUTATION`) | **Migrated (GraphQL with REST Fallback)** | Fully functional. |
| **User Authentication**| `POST /auth/login`, `/register/start` | *None in client* (Contract: `Login`, `Register`) | **REST Only** | Target contract specifies `Login`/`Register`, but client runs 100% on REST. |
| **User Profile / Me** | `GET /auth/me`, `/users/:id` | *None in client* (Contract: `Me`, `PublicProfile`) | **REST Only** | Client calls REST `/auth/me` and `/users/:id`. |
| **Follow / Unfollow** | `POST /users/:id/follow` | *None in client* (Contract: `FollowUser`, `UnfollowUser`) | **REST Only** | Client calls REST endpoints. |
| **Containers / Saved** | `GET /containers` | *None* (No GraphQL operation planned) | **REST Only** | REST-only feature. |

---

## 12. Android Caller Mapping & Architecture Recommendations

### 12.1 Recommended Android Networking Stack
1. **GraphQL Operations:** **Apollo Kotlin 3.x/4.x** (`com.apollographql.apollo3`).
   - Generates strongly-typed Kotlin models directly from `.graphql` files.
   - Built-in normalized cache (`SqlNormalizedCacheFactory`) for instant offline feed rendering.
   - Flow-based queries and mutations (`apolloClient.query(...).toFlow()`).
2. **REST Endpoints:** **Retrofit 2.x + OkHttp 4.x**.
   - Handles Auth, Registration, File Uploads, Notes, and Settings.
   - Serialization via `kotlinx.serialization` or `Moshi`.
3. **HTTP Engine Sharing:** Share a single configured `OkHttpClient` between Apollo Kotlin and Retrofit to reuse connection pools, SSL sessions, and interceptors.

### 12.2 OkHttp Interceptor & Authenticator Architecture
```kotlin
// OkHttp Client Configuration for Android
val okHttpClient = OkHttpClient.Builder()
    .addInterceptor(AuthHeaderInterceptor(tokenManager))
    .authenticator(TokenRefreshAuthenticator(tokenManager, authApiService))
    .cookieJar(SessionCookieJar(context)) // Handles cpa_token cookie cross-domain
    .connectTimeout(30, TimeUnit.SECONDS)
    .readTimeout(30, TimeUnit.SECONDS)
    .build()
```

- **`AuthHeaderInterceptor`:** Reads active `access_token` from `EncryptedSharedPreferences` and attaches `Authorization: Bearer <token>` to every request.
- **`TokenRefreshAuthenticator` (Mutex-Protected):** Intercepts HTTP 401. Acquires a Mutex lock to prevent multi-request refresh storms, calls `POST /auth/refresh`, updates stored tokens, and retries the original request.
- **`TokenManager`:** Backed by Android Keystore using `MasterKey` and `EncryptedSharedPreferences`.

### 12.3 Android Screen-to-Service Mapping

| Android Screen / Feature | Architecture Component | Primary Networking Client | Operations / Endpoints Used |
|---|---|---|---|
| **Login Screen** | `LoginViewModel` → `AuthRepository` | Retrofit (`AuthApi`) | `POST /auth/login`, `POST /auth/mfa/verify-backup-code` |
| **Registration Flow** | `RegisterViewModel` → `RegisterRepository` | Retrofit (`AuthApi`) | `POST /auth/register/start`, `verify-email-otp`, `PATCH identity`, `PATCH profile` |
| **Feed Screen** | `FeedViewModel` → `FeedRepository` | Apollo Kotlin (`ApolloClient`) | `GetFeedQuery`, fallback: `PostsApi.getPosts()` |
| **Post Detail Screen** | `PostDetailViewModel` → `PostRepository` | Apollo Kotlin | `GetPostByIdQuery`, `ClapPostMutation`, `AddPostCommentMutation` |
| **Stories Tray** | `StoriesViewModel` → `StoriesRepository` | Apollo Kotlin + Retrofit | `GetStoriesQuery`, `CreateStoryMutation`, `POST /upload/story` |
| **Shorts Screen** | `ShortsViewModel` → `VideosRepository` | Apollo Kotlin | `GetShortsQuery`, `ToggleVideoLikeMutation`, `ToggleVideoSaveMutation` |
| **Direct Messaging** | `DirectViewModel` → `DirectRepository` | Apollo Kotlin | `DirectInboxQuery`, `DirectConversationQuery`, `SendDirectMessageMutation` |
| **Search / Explore** | `SearchViewModel` → `SearchRepository` | Apollo Kotlin | `SearchExploreQuery`, `SearchSuggestionsQuery`, `SearchCreatorsQuery` |
| **Profile Screen** | `ProfileViewModel` → `UserRepository` | Retrofit (`UserApi`) | `GET /users/:id`, `POST /users/:id/follow`, `POST /users/:id/unfollow` |
| **Settings Screen** | `SettingsViewModel` → `SettingsRepository` | Retrofit (`SettingsApi`) | `GET /auth/devices`, `GET /auth/sessions`, `POST /upload/avatar` |
| **Create Post Screen** | `CreatePostViewModel` → `PostRepository` | Retrofit (`UploadApi`, `PostApi`) | `POST /upload/media`, `POST /posts` |
| **Notifications** | `NotificationViewModel` → `NotificationRepository` | OkHttp (SSE) + Retrofit | `GET /notifications/stream` (SSE), `GET /notifications` |


---

## 13. Contract Comparison & Mismatches

A detailed audit was conducted comparing the target FocusGram GraphQL contract against the current client codebase. A total of **29 contract mismatches and architectural discrepancies** were discovered:
- **22 missing GraphQL operations:** All identity, onboarding, profile, relationship, privacy, and parental consent operations exist *only* in the legacy REST layer and have zero GraphQL definitions in `src/api/graphql.js`.
- **7 structural schema type mismatches:** Differences in casing, nullability, token transmission shapes, and enumeration definitions between the client normalizers and backend schemas.

### 13.1 Missing Target GraphQL Operations (22 Items)

| # | Target Operation | Type | Expected Contract Purpose | Current Codebase Status | Existing REST Implementation |
|---|---|---|---|---|---|
| 1 | `UsernameAvailable` | Query | Check if handle is available | **Missing from GraphQL** | `GET /auth/register/username-available?username=...` |
| 2 | `PasswordPolicy` | Query | Fetch password rules & regex | **Missing from GraphQL** | Hardcoded client-side validation constants |
| 3 | `Me` | Query | Fetch current authenticated user | **Missing from GraphQL** | `GET /auth/me` |
| 4 | `PublicProfile` | Query | Fetch user profile by username | **Missing from GraphQL** | `GET /users/:username/profile` |
| 5 | `InterestTags` | Query | Fetch available tags for onboarding | **Missing from GraphQL** | Hardcoded client tag constants |
| 6 | `FollowRequests` | Query | List pending incoming follow requests | **Missing from GraphQL** | `GET /users/follow-requests` |
| 7 | `NotificationSettings` | Query | Fetch user notification preferences | **Missing from GraphQL** | `GET /notifications/settings` |
| 8 | `ConsentStatus` | Query | Check minor consent status | **Missing from GraphQL** | `GET /auth/register/status` |
| 9 | `Login` | Mutation | Authenticate email/password | **Missing from GraphQL** | `POST /auth/login` |
| 10 | `Register` | Mutation | Create initial user account | **Missing from GraphQL** | `POST /auth/register/start` + `PATCH identity` |
| 11 | `RefreshTokens` | Mutation | Rotate access/refresh token pair | **Missing from GraphQL** | `POST /auth/refresh` |
| 12 | `SendEmailOtp` | Mutation | Dispatch email verification code | **Missing from GraphQL** | `POST /auth/register/start`, `POST /auth/resend-verification` |
| 13 | `VerifyEmailOtp` | Mutation | Verify 6-digit OTP code | **Missing from GraphQL** | `POST /auth/verify-email-otp` |
| 14 | `SendMagicLink` | Mutation | Dispatch passwordless magic link | **Missing from GraphQL** | Not implemented on client (OTP used instead) |
| 15 | `ResetPassword` | Mutation | Set new password with token | **Missing from GraphQL** | `POST /auth/reset-password` |
| 16 | `LoginWithGoogle` | Mutation | Exchange Google ID token for session | **Missing from GraphQL** | `GET /auth/google` (browser redirect) |
| 17 | `LoginWithGithub` | Mutation | Exchange GitHub OAuth code for session | **Missing from GraphQL** | `GET /auth/github` (browser redirect) |
| 18 | `Logout` | Mutation | Terminate current session | **Missing from GraphQL** | `POST /auth/logout` |
| 19 | `CompleteOnboarding` | Mutation | Finalize user onboarding steps | **Missing from GraphQL** | `POST /auth/register/complete` |
| 20 | `UpdateProfile` | Mutation | Update bio, avatar, links | **Missing from GraphQL** | `PATCH /users/:id`, `PATCH /auth/register/profile` |
| 21 | `SetAccountPrivacy` | Mutation | Toggle private/public account | **Missing from GraphQL** | `PATCH /users/:id` (`is_private`) |
| 22 | `FollowUser` | Mutation | Follow or request to follow user | **Missing from GraphQL** | `POST /users/:id/follow` |
| 23 | `UnfollowUser` | Mutation | Unfollow user | **Missing from GraphQL** | `POST /users/:id/unfollow` |
| 24 | `ApproveFollowRequest` | Mutation | Accept pending follow request | **Missing from GraphQL** | `POST /users/follow-requests/:id/accept` |
| 25 | `RejectFollowRequest` | Mutation | Decline pending follow request | **Missing from GraphQL** | `POST /users/follow-requests/:id/reject` |
| 26 | `ChangePassword` | Mutation | Update user password | **Missing from GraphQL** | `POST /auth/change-password` |
| 27 | `UpdateNotificationSettings` | Mutation | Save notification toggles | **Missing from GraphQL** | `PATCH /notifications/settings` |
| 28 | `RecordMinorConsent` | Mutation | Save guardian details for minor | **Missing from GraphQL** | `POST /auth/register/parental-consent` |
| 29 | `VerifyGuardianOtp` | Mutation | Verify OTP sent to guardian | **Missing from GraphQL** | `POST /auth/verify-otp` (generic) |

### 13.2 Structural Schema & Field Mismatches (7 Items)
1. **Field Casing (CamelCase vs. Snake_case):** Target GraphQL schemas specify `avatarUrl`, `isPrivate`, `followersCount`, `isVerified`. The current REST backend returns `avatar_url`, `is_private`, `followers_count`, `is_verified`. The client had to write adapter functions (`normalizeGraphQLUser` in `src/api/graphql.js`) to bridge this gap.
2. **AuthPayload Token Structure:** Target contract specifies an `AuthPayload` returning `{ accessToken, refreshToken, user }`. The current REST `/auth/login` returns `{ access_token, user }` and sets `cpa_token` via an HTTP-only cookie, never returning a `refreshToken` string in JSON.
3. **AccountType Enumeration:** Contract defines `enum AccountType { STUDENT, PROFESSIONAL, CREATOR }`. REST backend returns lowercase strings (`'student'`, `'professional'`, `'creator'`).
4. **FollowingStatus Enumeration:** Contract specifies `FollowingStatus` (`NOT_FOLLOWING`, `FOLLOWING`, `REQUESTED`). REST backend returns boolean `following: true/false` and string `status: 'following' | 'requested'`.
5. **Feed Pagination Shape:** In `GetFeed`, the client expects Relay-style connection pagination (`edges { node }`, `pageInfo { hasNextPage, endCursor }`). The REST fallback `/posts` returns a flat array with `hasMore: boolean`.
6. **Parental Consent Data Types:** Contract expects `ConsentInfo { guardianEmail, status, recordedAt }`. Client currently submits `{ guardianEmail, minorAge }` to `/auth/register/parental-consent`.
7. **Post Clap vs. Like:** Contract references post liking; codebase implements `ClapPost` / `UnclapPost` with cumulative integer clap counts (`clapCount`) rather than binary like booleans.

---

## 14. Unused, Legacy, and Deprecated Endpoints

The audit revealed several legacy patterns and endpoint variations:
1. **Legacy Auth Redirect Storage Keys:** `src/utils/navigation.js` contains fallback checks for deprecated sessionStorage keys: `cpa_auth_return` and `cpa_post_login_redirect`.
2. **Duplicate Upload Routes:** Both direct `/upload/media` and internal Next.js `/api/upload/media` exist in parallel. Mobile clients should eliminate the Next.js server proxy and communicate directly with `/upload/media`.
3. **Legacy College API Handlers:** `src/utils/notesApi.js` references legacy college resource query patterns that have been superseded by the Next.js dynamic App Router routes in `app/notes/`.
4. **Raw Supabase Client Call Sites:** Direct Supabase SDK client usage exists in `src/lib/mfa.js` (for MFA enrollment/verification) and `src/components/saved/SavedHub.jsx` (for Supabase session inspection). These bypass the custom Axios API client and represent legacy architectural technical debt.

---

## 15. Backend Information Required (Unknowns & Blockers)

The following **12 architectural items** cannot be determined from the client codebase alone and must be explicitly clarified and confirmed by the backend engineering team before starting Android development:

1. **Exact Production GraphQL Endpoint [CONFIRMED & RESOLVED]:** Confirmed production base URL is `https://api.codeplusacademy.in/api` and GraphQL endpoint is `https://api.codeplusacademy.in/api/graphql`. Android production flavor must target this host.
2. **Access Token Lifetime (TTL):** The client codebase has no access token expiration check and relies entirely on receiving HTTP 401 to refresh tokens. The Android team requires the exact access token TTL (e.g. 15 minutes, 1 hour).
3. **Refresh Token Lifetime & Storage Strategy:** The client currently receives an HTTP-only cookie (`cpa_token`). Is the backend able to provide a standard `refreshToken` string in JSON for native Android clients, and what is its expiration period (e.g. 30 days)?
4. **JWT Expiry & Clock Skew Tolerance:** What is the server-side leeway for JWT timestamp validation?
5. **Google OAuth Client ID (`serverClientId`):** The web client redirects browser tabs to `/auth/google`. Android native Google Sign-In (Credential Manager / Google Identity Services) requires an explicit Web Client ID (`serverClientId`) to obtain an ID token.
6. **Magic Link Verification Scheme:** Does the backend support custom deep link schemes (e.g. `focusgram://auth/verify?token=...`) for email magic links, or must they route through HTTPS universal links?
7. **Multi-Factor Authentication (MFA) Strategy:** Is MFA intended to run through the Supabase MFA API (`supabase.auth.mfa.*`) or through FocusGram REST endpoints (`/auth/mfa/...`) on Android?
8. **GitHub OAuth Mobile Flow:** What is the registered callback redirect URI for native mobile GitHub authentication?
9. **Direct S3 / Storage Presigned URLs:** Does the backend support generating presigned S3/CloudFront upload URLs for large media (videos/shorts), or must Android upload directly via `multipart/form-data` to `/upload/media`?
10. **Username Validation Specification:** What is the exact server-side regex and blacklist for usernames (length, allowed special characters)?
11. **Password Complexity Policy:** What are the server-side password enforcement rules (minimum length, special characters, entropy requirements)?
12. **Interest Tags & Account Types Source of Truth:** Should Android fetch available interest tags and onboarding categories dynamically from an API, or are they fixed client enums?

---

## 16. Security Findings Relevant to Integration

### 16.1 Hardcoded Anonymous Keys in Source Code
- **Finding:** Hardcoded Supabase Anonymous Keys were discovered in client source files:
  - `src/lib/supabaseClient.js:5`
  - `src/lib/supabaseContent.js:11,69`
- **Assessment:** While Supabase anonymous keys are intended to be public, hardcoding fallback values directly in client bundles bypasses environment variable isolation.
- **Redaction Applied:** All secret values in this report have been redacted as `[REDACTED — SECRET VALUE PRESENT]`.
- **Android Recommendation:** Android builds must inject keys exclusively through Gradle `BuildConfig` variables or Android Keystore, never committing raw strings to source repositories.

### 16.2 Token Storage Vulnerabilities
- **Finding:** The web application stores `cpa_access_token` in `localStorage`.
- **Risk:** Any client-side XSS vulnerability could expose stored access tokens.
- **Android Requirement:** Android **must not** store tokens in unencrypted `SharedPreferences`. All tokens must be encrypted using `EncryptedSharedPreferences` backed by `MasterKey` in the Android Keystore.

### 16.3 Cookie-Based Authentication vs. Native Mobile Clients
- **Finding:** The backend relies heavily on `withCredentials: true` and the `cpa_token` HTTP-only cookie.
- **Risk:** Standard mobile HTTP clients (OkHttp / Retrofit) do not persist cookies across app restarts unless explicitly configured.
- **Remediation:** Android network client must implement a persistent `CookieJar` or the backend must provide explicit Bearer token refresh semantics.

### 16.4 Sanitized Telemetry & Log Protection
- **Finding:** `src/api/graphql.js` implements `logGraphQLFallback()` with error sanitization.
- **Guideline:** Android network logging interceptors (e.g. `HttpLoggingInterceptor`) must be configured to redact `Authorization` and `Cookie` headers in release builds (`level = Level.NONE` or custom `redactHeader`).

---

## 17. Recommended Migration Order

To mitigate risk and deliver working features incrementally, the Android engineering team should execute the migration in **eight sequential phases**:

```
[Phase 1: Auth & Keystore]
       │
       ▼
[Phase 2: User Profiles]
       │
       ▼
[Phase 3: Media Uploads]
       │
       ▼
[Phase 4: Feed & Apollo]
       │
       ▼
[Phase 5: Stories]
       │
       ▼
[Phase 6: Videos & Shorts]
       │
       ▼
[Phase 7: Direct Messaging]
       │
       ▼
[Phase 8: Explore & Notes]
```

1. **Phase 1: Core Authentication & Token Lifecycle (REST)**
   - Implement Retrofit `AuthApi` (`/auth/login`, `/auth/register/*`, `/auth/refresh`).
   - Configure OkHttp with `TokenAuthenticator` (401 mutex) and Keystore-backed `EncryptedSharedPreferences`.
   - Implement Google Sign-In via Android Credential Manager.
2. **Phase 2: User Profiles & Relationships (REST / GraphQL Transition)**
   - Implement `UserApi` (`/users/:id`, `/users/:id/follow`, `/users/:id/unfollow`).
   - Wire user session state and profile caching.
3. **Phase 3: Media Upload Pipeline**
   - Implement multipart upload service to `POST /upload/media` and `POST /upload/avatar`.
   - Add image compression, cropping, and MIME-type validation.
4. **Phase 4: Social Feed & Posts (Apollo Kotlin Integration)**
   - Configure Apollo Kotlin client with normalized cache.
   - Implement `GetFeedQuery`, `GetPostByIdQuery`, `ClapPostMutation`, `AddPostCommentMutation`.
   - Implement REST fallback repository to `/posts`.
5. **Phase 5: Stories & Ephemeral Content**
   - Implement `GetStoriesQuery`, `CreateStoryMutation`, and `/upload/story`.
   - Build auto-advancing story viewer UI.
6. **Phase 6: Videos, Shorts & Interactivity**
   - Implement `GetShortsQuery`, `GetVideosQuery`, `ToggleVideoLikeMutation`.
   - Integrate ExoPlayer for seamless vertical video swiping and caching.
7. **Phase 7: Direct Messaging & Real-Time Events**
   - Implement `DirectInboxQuery`, `DirectConversationQuery`, `SendDirectMessageMutation`.
   - Connect OkHttp SSE client to `GET /notifications/stream`.
8. **Phase 8: Search, Explore & Auxiliary Modules**
   - Implement `SearchExploreQuery`, `SearchSuggestionsQuery`, `SearchCreatorsQuery`.
   - Integrate Saved Containers, College Notes, and Support Standing APIs.

---

## 18. Final Integration Checklist

### Pre-Integration & Architecture
- [ ] Backend team has confirmed production GraphQL URL and access token TTL.
- [ ] Backend team has confirmed refresh token format for mobile (JSON token pair vs. CookieJar).
- [ ] Google OAuth `serverClientId` provisioned and verified in Google Cloud Console.
- [ ] Deep linking scheme (`focusgram://`) registered in AndroidManifest.xml for OAuth and magic links.

### Networking & Security Implementation
- [ ] Apollo Kotlin SDK (`com.apollographql.apollo3`) added to Android build dependencies.
- [ ] Shared `OkHttpClient` configured with connection pooling and timeouts.
- [ ] `AuthHeaderInterceptor` implemented to inject `Bearer <access_token>` from Keystore.
- [ ] `TokenAuthenticator` implemented with thread-safe Mutex lock for automatic 401 refresh.
- [ ] `EncryptedSharedPreferences` configured for secure token storage.
- [ ] Release build logging rules configured to redact `Authorization` and `Cookie` headers.

### Feature Implementation & Verification
- [ ] Authentication: Login, Registration, OTP, Password Reset, and MFA challenge modal verified.
- [ ] Profile: Profile display, follower/following lists, and follow/unfollow actions verified.
- [ ] Feed: Paginated feed rendering with Apollo normalized cache verified.
- [ ] Offline / Degradation: Verify UI gracefully falls back to REST when GraphQL fails.
- [ ] Media Upload: Multipart image/video upload verified with progress tracking.
- [ ] Stories: Story tray fetching and ephemeral creation verified.
- [ ] Shorts: Vertical video playback and like/save mutations verified.
- [ ] Direct Messaging: Inbox delta polling and message sending verified.
- [ ] Real-time: SSE notifications stream verified.

