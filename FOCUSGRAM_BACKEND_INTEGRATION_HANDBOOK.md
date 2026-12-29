# FOCUSGRAM BACKEND INTEGRATION HANDBOOK
## The Official Engineering Reference for Android Developers & Interns

```
========================================================================================
FOCUSGRAM BACKEND INTEGRATION HANDBOOK
Document Version: 1.0.0
Classification: INTERNAL TECHNICAL MANUAL — ZERO SECRETS ENFORCED
Target Audience: Android Engineers, Mobile Architects, Integration Interns
Base Worktree: Front-end/api_graphql_discovery_focusgram
Audit Reference: FOCUSGRAM_API_GRAPHQL_INTEGRATION_INVENTORY.md
Generated Date: 2026-09-11
========================================================================================
```

---

# 01. Document Overview

### 1.1 Purpose
The **FocusGram Backend Integration Handbook** is the canonical, production-grade technical manual for Android developers and interns integrating mobile applications with the FocusGram backend platform. This handbook bridges the gap between client UI requirements and backend interface contracts. It eliminates ambiguity, documents both active and fallback mechanisms, provides concrete contract models, and establishes clear security boundaries.

### 1.2 Target Audience & Usage
- **Android Junior Engineers & Interns:** Use this document as your daily blueprint. Follow the endpoint templates, request/response shapes, error handling tables, and data models to build type-safe Retrofit services and Apollo Kotlin operations.
- **Android Senior Engineers & Tech Leads:** Use the architecture overviews, token lifecycle state machines, REST ↔ GraphQL mapping matrix, and contract discrepancy logs to direct sprint planning, API client design, and backend alignment.
- **QA & Automation Engineers:** Use the endpoint catalogs, validation rules, status codes, and error dictionaries to design end-to-end integration and mock tests.

### 1.3 How to Read This Handbook
1. **Product Terminology (Section 02):** Understand what each domain means in the FocusGram ecosystem before touching code.
2. **Architecture & Network Layer (Sections 03–09):** Review base URLs, authentication headers, error hierarchies, and common envelopes.
3. **Domain API References (Sections 10–24):** Consult the dedicated chapters for detailed endpoint specifications.
4. **Deep-Dive Mechanics (Sections 25–28):** Master pagination cursors, token refresh mutexes, and fallback degradation triggers.
5. **Android Architecture & Models (Sections 29–30):** Implement Clean Architecture patterns, Keystore storage, and data models.
6. **Master Indexes & Governance (Sections 31–37):** Reference unique IDs (`REST-xxx`, `GQL-xxx`), track open backend blockers, and enforce security rules.

### 1.4 Status Taxonomy
Every endpoint and operation in this handbook is categorized with a strict empirical status:
- **`CONFIRMED`**: Empirically verified in active production code with matching client and backend call sites.
- **`INFERRED`**: Structure strongly evidenced by surrounding call contexts, normalizers, or UI handlers, but requiring live runtime verification.
- **`LEGACY`**: Older route or pattern still supported for backwards compatibility but slated for deprecation.
- **`DEPRECATED`**: Obsolete endpoint scheduled for removal; Android clients must NOT implement new integrations against this route.
- **`UNKNOWN / BACKEND CONFIRMATION REQUIRED`**: Behavior, parameter constraint, or configuration value not determinable from frontend source alone.

---

# 02. FocusGram Product & Brand Reference

The following table documents the official FocusGram product concepts, vocabulary, and technical representations discovered across the codebase. Android developers must preserve these terms in UI copy, repository naming, and ViewModel architecture.

```
+---------------------------------------------------------------------------------------------------------+
|                                    FOCUSGRAM PRODUCT TAXONOMY                                           |
+---------------------------------------------------------------------------------------------------------+
| Product Concept    | Meaning & Domain Scope                  | Primary Interface | Android Terminology  |
+--------------------+-----------------------------------------+-------------------+----------------------+
| FocusGram          | The overarching platform & application  | Brand / App       | FocusGram            |
| Posts              | Long-form social feed updates with media| GraphQL & REST    | Post / PostCard      |
| Stories            | Ephemeral 24-hour visual media snippets | GraphQL & REST    | Story / StoryTray    |
| Shorts             | Vertical short-form videos (<60s)       | GraphQL & REST    | Short / ShortsFeed   |
| Videos             | Standard landscape & tutorial videos    | GraphQL & REST    | Video / VideoDetail  |
| Feed               | Chronological/algorithmic post stream   | GraphQL & REST    | Feed / HomeFeed      |
| Explore            | Discovery grid of trending media & tags | GraphQL & REST    | Explore / GridView   |
| Search             | Multi-entity search (users, posts, tags)| GraphQL & REST    | Search / AutoComplete|
| Creators           | Verified & professional content authors | GraphQL & REST    | Creator / Dashboard  |
| Direct Messages    | 1-on-1 private messaging channels       | GraphQL & REST    | Direct / MessageDock |
| Message Requests   | Inbound DMs from non-connections        | GraphQL & REST    | MessageRequest       |
| Profiles           | Public & private user portfolio screens | REST & GraphQL    | Profile / UserHeader |
| Followers          | Users subscribed to another's updates   | REST              | Follower / FollowList|
| Following          | Accounts the current user subscribes to | REST              | Following / FollowBtn|
| Private Accounts   | Accounts requiring follow approval      | REST & GraphQL    | PrivateAccount / Lock|
| Saved Containers   | Categorized bookmarks & collections     | REST              | Container / SavedHub |
| Notes Arena        | Academic study materials & college docs | REST              | Note / CollegeHub    |
| Articles           | Editorial blog posts & guides           | REST              | Article / Reader     |
| Interests          | Taxonomy tags selected during onboarding| REST              | InterestTag / Chip   |
| Account Types      | Student, Professional, Creator tiers    | REST & GraphQL    | AccountType (Enum)   |
| Claps              | Non-binary appreciation reaction (1..N) | GraphQL & REST    | Clap / ClapButton    |
+--------------------+-----------------------------------------+-------------------+----------------------+
```

### Detailed Concept Specifications

#### 1. Term: FocusGram
- **Meaning:** The unified educational and social networking ecosystem combining student notes, professional networking, and visual creator content.
- **Backend Representation:** Platform configuration root; multi-tenant application scope.
- **Relevant API:** System configurations, analytics, and global base URLs.
- **Android Terminology:** `FocusGram` (Application Name, Application ID namespace).
- **Notes:** Do not refer to the app as CPA Social or CPA Content in user-facing Android strings; CPA represents the parent organization (Code Plus Academy), while FocusGram is the product name.

#### 2. Term: Posts
- **Meaning:** Standard social timeline entries supporting text captions, multi-image carousels, embedded code snippets, YouTube URLs, and GitHub repository attachments.
- **Backend Representation:** `Post` entity (`id`, `caption`, `slug`, `media_urls`, `author_id`, `clap_count`, `view_count`).
- **Relevant API:** `GetFeedQuery`, `GetPostByIdQuery`, `POST /posts`, `PUT /posts/:id`, `DELETE /posts/:id`.
- **Android Terminology:** `Post`, `PostItem`, `PostCard`.
- **Notes:** Posts use claps rather than simple binary likes.

#### 3. Term: Stories
- **Meaning:** Ephemeral media items (images or video clips) that expire 24 hours after creation. Displayed horizontally at the top of the feed.
- **Backend Representation:** `Story` entity (`id`, `media_url`, `caption`, `duration`, `created_at`, `expires_at`, `author`).
- **Relevant API:** `GetStoriesQuery`, `CreateStoryMutation`, `DELETE /stories/:id`, `POST /upload/story`.
- **Android Terminology:** `Story`, `StoryBar`, `StoryViewer`.
- **Notes:** Stories support duration properties (typically 5 to 30 seconds).

#### 4. Term: Shorts
- **Meaning:** Vertical high-engagement video content formatted for 9:16 mobile screens with infinite vertical scrolling.
- **Backend Representation:** `Video` entity with short format flags or discrete `Short` node (`id`, `video_url`, `thumbnail_url`, `duration`, `like_count`, `comment_count`).
- **Relevant API:** `GetShortsQuery`, `GET /shorts`.
- **Android Terminology:** `Short`, `ShortsFeed`, `ShortsPlayerFragment`.
- **Notes:** Do NOT rename to Reels, TikTok, or Fleets. Use `Shorts` consistently.

#### 5. Term: Videos
- **Meaning:** Standard landscape video tutorials, lectures, and long-form coding demonstrations.
- **Backend Representation:** `Video` entity with category, tags, duration, and recommendation links.
- **Relevant API:** `GetVideosQuery`, `GetVideoQuery`, `GetRecommendedVideosQuery`, `ToggleVideoLikeMutation`.
- **Android Terminology:** `Video`, `VideoDetailActivity`, `VideoPlayerView`.

#### 6. Term: Claps
- **Meaning:** Appreciation interaction mechanism for Posts. A user can tap multiple times or toggle claps on a post.
- **Backend Representation:** `clapCount` (integer) and `viewerContext.hasClapped` (boolean).
- **Relevant API:** `ClapPostMutation`, `UnclapPostMutation`, `POST /posts/:id/clap`, `DELETE /posts/:id/clap`.
- **Android Terminology:** `Clap`, `ClapCount`, `ClapButton`.
- **Notes:** Distinguish from `Like`, which is used for Videos and Comments.

#### 7. Term: Saved Containers
- **Meaning:** User-created thematic folders/collections used to bookmark posts, videos, articles, and study notes.
- **Backend Representation:** `Container` entity (`id`, `title`, `description`, `is_private`, `items`).
- **Relevant API:** `GET /containers`, `POST /containers`, `POST /containers/:id/items`.
- **Android Terminology:** `Container`, `SavedHub`, `BookmarkFolder`.

#### 8. Term: Notes Arena
- **Meaning:** College-specific academic repository where students share semester study materials, lecture notes, syllabus guides, and previous question papers.
- **Backend Representation:** `Note` entity linked to `College`, `Branch`, and `Semester`.
- **Relevant API:** `GET /notes`, `POST /notes`, `GET /colleges`, `POST /api/upload/media`.
- **Android Terminology:** `Note`, `CollegeHub`, `StudyResource`.

#### 9. Term: Account Types
- **Meaning:** User tier classification determining feature entitlements and badge displays.
- **Backend Representation:** Enum string: `student`, `professional`, `creator`.
- **Relevant API:** `PATCH /auth/register/account-type`, `User.accountType`.
- **Android Terminology:** `AccountType` (Enum: `STUDENT`, `PROFESSIONAL`, `CREATOR`).

---

# 03. Backend Architecture Overview

FocusGram utilizes a hybrid distributed architecture designed to balance rapid client rendering against secure identity and asset management:

```
+------------------------------------------------------------------------------------+
|                               FOCUSGRAM CLIENT NETWORK TOPOLOGY                    |
+------------------------------------------------------------------------------------+

                          +-----------------------------+
                          |   FocusGram Android Client  |
                          +--------------+--------------+
                                         |
              +--------------------------+--------------------------+
              |                          |                          |
              v                          v                          v
     +-----------------+        +-----------------+        +-----------------+
     |  Apollo Kotlin  |        |    Retrofit     |        |   OkHttp Engine |
     |  GraphQL Client |        |   REST Client   |        |  (Upload / SSE) |
     +--------+--------+        +--------+--------+        +--------+--------+
              |                          |                          |
              | POST /graphql            | GET / POST / PATCH       | Multipart / Stream
              | (Content & Feeds)        | (Auth, Identity, Notes)  | (/upload/*, SSE)
              v                          v                          v
+------------------------------------------------------------------------------------+
|                         FOCUSGRAM BACKEND REVERSE PROXY / GATEWAY                  |
|                        Base URL: <API_BASE_URL> (e.g. /api)                        |
+------------------------------------+-----------------------------------------------+
                                     |
    +--------------------------------+-------------------------------+
    |                                |                               |
    v                                v                               v
+---------------------+    +---------------------+         +---------------------+
| GraphQL Engine      |    | REST Service Layer  |         | Media Storage S3/R2 |
| (Resolvers, Graph)  |    | (Auth, Users, Notes)|         | & CloudFront CDN    |
+----------+----------+    +----------+----------+         +----------+----------+
           |                          |                               |
           +--------------------------+                               |
                                      |                               |
                                      v                               v
                           +---------------------+         +---------------------+
                           | PostgreSql Social & |         | Content Assets CDN  |
                           | Content Databases   |         | <CDN_BASE_URL>      |
                           +---------------------+         +---------------------+
```

### Architectural Divisions
1. **Content & Interaction Plane (GraphQL Primary):** High-velocity, deeply nested data graphs (Feed, Post Details, Comments, Stories, Shorts, Search, Direct Messages) are served through GraphQL (`POST /graphql`). This minimizes mobile round trips and eliminates over-fetching.
2. **Identity, Administration & Governance Plane (REST Primary):** Sensitive, stateful transactional flows (Login, Registration, OTP, MFA, Password Reset, Devices, Sessions, Settings, Support Claims) are managed via discrete REST endpoints.
3. **Media Pipeline:** Static files, avatar images, and post media are dispatched via `multipart/form-data` to specialized upload endpoints (`/upload/media`, `/upload/avatar`, `/upload/story`), which store binary payloads in S3-compatible cloud buckets and return immutable CDN URLs.
4. **Real-Time Notification Plane:** Unidirectional event streaming utilizes Server-Sent Events (SSE) via `GET /notifications/stream`, while chat inboxes utilize high-efficiency delta timestamp polling (`DirectInbox(since: $timestamp)`).

---

# 04. Environments & Base URLs

### 4.1 Environment Configuration Keys
The FocusGram web frontend references backend environments via `process.env`. On Android, these must be configured via Gradle `BuildConfig` fields and product flavors.

| Environment / Variable Name | Description | Android Gradle Representation |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Base API host URL for both REST and GraphQL | `BuildConfig.API_BASE_URL` |
| `NEXT_PUBLIC_ENABLE_GRAPHQL` | Feature toggle to switch GraphQL operations to REST | `BuildConfig.ENABLE_GRAPHQL` |
| `NEXT_PUBLIC_CDN_BASE_URL` | Base CDN domain for media images/videos | `BuildConfig.CDN_BASE_URL` |
| `NEXT_PUBLIC_MEDIA_BASE_URL` | Secondary/fallback asset storage domain | `BuildConfig.MEDIA_BASE_URL` |
| `NEXT_PUBLIC_CLOUDFRONT_DOMAIN` | Distribution domain for video streaming | `BuildConfig.CLOUDFRONT_DOMAIN` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Social DB instance URL | `BuildConfig.SUPABASE_URL` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Social DB Anonymous Public Key | `[REDACTED — SECRET VALUE PRESENT]` |
| `NEXT_PUBLIC_SUPABASE_CONTENT_URL` | Supabase Content DB instance URL | `BuildConfig.SUPABASE_CONTENT_URL` |
| `NEXT_PUBLIC_SUPABASE_CONTENT_ANON_KEY`| Supabase Content DB Anonymous Public Key | `[REDACTED — SECRET VALUE PRESENT]` |

### 4.2 Standard Endpoint Resolution Paths
- **REST Endpoints Base:** `<API_BASE_URL>/<route>` (e.g. `https://api.codeplusacademy.in/api/auth/login`)
- **GraphQL Endpoint:** `<API_BASE_URL>/graphql` (e.g. `https://api.codeplusacademy.in/api/graphql`)
- **SSE Notification Stream:** `<API_BASE_URL>/notifications/stream`
- **Media Upload Base:** `<API_BASE_URL>/upload/<category>`

### 4.3 Environment Flavor Matrix (Recommended Android Setup)
```groovy
flavorDimensions "environment"
productFlavors {
    dev {
        dimension "environment"
        buildConfigField "String", "API_BASE_URL", "\"http://10.0.2.2:3001/api\""
        buildConfigField "Boolean", "ENABLE_GRAPHQL", "true"
        buildConfigField "String", "CDN_BASE_URL", "\"http://10.0.2.2:3001/uploads\""
    }
    staging {
        dimension "environment"
        buildConfigField "String", "API_BASE_URL", "\"https://staging-api.focusgram.example.com/api\""
        buildConfigField "Boolean", "ENABLE_GRAPHQL", "true"
        buildConfigField "String", "CDN_BASE_URL", "\"https://staging-cdn.focusgram.example.com\""
    }
    prod {
        dimension "environment"
        buildConfigField "String", "API_BASE_URL", "\"https://api.codeplusacademy.in/api\""
        buildConfigField "Boolean", "ENABLE_GRAPHQL", "true"
        buildConfigField "String", "CDN_BASE_URL", "\"https://cdn.focusgram.example.com\""
    }
}
```

---

# 05. Authentication

FocusGram employs a dual-token authentication scheme utilizing short-lived Bearer access tokens and persistent session credentials.

```
+------------------------------------------------------------------------------------+
|                             AUTHENTICATION TOKEN LIFECYCLE                         |
+------------------------------------------------------------------------------------+

     User Credentials (Email/Password)
                    |
                    v
          POST /api/auth/login
                    |
      +-------------+-------------+
      |                           |
      | 200 OK                    | 200 OK (MFA Required)
      v                           v
{ access_token, user }    { mfa_required: true, factor_id: "..." }
      |                           |
      |                           v
      |                   Prompt TOTP / Backup Code
      |                   POST /auth/mfa/verify-backup-code
      |                           |
      +-------------+-------------+
                    |
                    v
    Save `access_token` into Android Keystore
    Save session cookies into OkHttp CookieJar
                    |
                    v
    Subsequent API Requests:
    Header: `Authorization: Bearer <access_token>`
                    |
                    | (Token Expires -> Server returns 401 Unauthorized)
                    v
    OkHttp Authenticator Intercepts 401:
    Acquires Mutex Lock
    POST /api/auth/refresh
                    |
      +-------------+-------------+
      | 200 OK                    | 401 / 403 Failed
      v                           v
Update Keystore & Retry   Clear Stored Credentials
Original Request          Redirect User to LoginActivity
```

### 5.1 Login Specifications
- **Route:** `POST /auth/login`
- **Auth Required:** No
- **Headers:** `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "email": "<EMAIL>",
    "password": "<PASSWORD>"
  }
  ```
- **Success Response (Standard):**
  ```json
  {
    "access_token": "<ACCESS_TOKEN>",
    "user": {
      "id": "<USER_ID>",
      "email": "<EMAIL>",
      "username": "<USERNAME>",
      "fullName": "<NAME>",
      "account_type": "student",
      "avatar_url": "<CDN_URL>"
    }
  }
  ```
- **Success Response (MFA Enforced):**
  ```json
  {
    "mfa_required": true,
    "factor_id": "<MFA_FACTOR_ID>"
  }
  ```

---

# 06. Authorization

Authorization is strictly role- and resource-bounded across all services:
1. **Public Resources (No Auth):**
   - Public user profile views (`GET /users/:username/profile`)
   - Articles and educational catalogs (`GET /articles`, `GET /colleges`)
   - Username availability checks (`GET /auth/register/username-available`)
   - Login, password recovery, and initial onboarding requests
2. **Authenticated Member Resources (Bearer Token Required):**
   - Feed interactions, claps, comments, post creation, direct messaging
   - Saved containers, notification streams, account privacy settings
   - Token refresh and device session management
3. **Role-Gated Resources:**
   - **Creator Actions:** Access to monetization stats and creator analytics (`/creator/*`). Requires `user.account_type == "creator"`.
   - **Professional Actions:** Verified badge entitlements and professional mentorship boards. Requires `user.account_type == "professional"`.
   - **Administrative Actions:** Moderation, claim adjudication, and system notices. Requires `user.is_admin == true`.

---

# 07. Common Request Conventions

All mobile HTTP requests dispatched by the Android application must adhere to the following standard conventions:

### 7.1 Required Headers

| Header | Type | When Required | Description |
|---|---|---|---|
| `Authorization` | String | All protected endpoints | Bearer token format: `Bearer <ACCESS_TOKEN>` |
| `Content-Type` | String | POST, PUT, PATCH | `application/json` for standard JSON payloads; omit manually for `multipart/form-data` |
| `Accept` | String | All requests | `application/json` |
| `User-Agent` | String | All requests | Client identifier: `FocusGram-Android/<VERSION_NAME> (<VERSION_CODE>; Android <SDK_INT>)` |
| `X-Client-Platform` | String | Recommended | `android` |
| `X-Client-Version` | String | Recommended | E.g. `1.0.0` |

### 7.2 Sanitized Request Example
```http
POST /api/posts HTTP/1.1
Host: api.codeplusacademy.in
Authorization: Bearer <ACCESS_TOKEN>
Content-Type: application/json
Accept: application/json
User-Agent: FocusGram-Android/1.0.0 (100; Android 34)
X-Client-Platform: android

{
  "caption": "Exploring Jetpack Compose and Apollo Kotlin on Android!",
  "media_urls": [
    "<CDN_BASE_URL>/uploads/posts/sample-1.webp"
  ],
  "tags": ["android", "kotlin"]
}
```

---

# 08. Common Response Conventions

### 8.1 REST Response Structure
Unlike some platforms that wrap every payload in `{ status, data, message }`, FocusGram returns direct entity representations or feature-scoped objects.

#### Single Entity Response
```json
{
  "post": {
    "id": "<POST_ID>",
    "caption": "<TEXT>",
    "clap_count": 42
  }
}
```

#### Paginated List Response (REST Fallback)
```json
{
  "posts": [
    { "id": "<POST_ID_1>", "caption": "<TEXT_1>" },
    { "id": "<POST_ID_2>", "caption": "<TEXT_2>" }
  ],
  "hasMore": true,
  "nextCursor": "<CURSOR_STRING>"
}
```

### 8.2 GraphQL Response Structure
All GraphQL responses strictly follow the official GraphQL specification:
```json
{
  "data": {
    "feed": {
      "pageInfo": {
        "hasNextPage": true,
        "endCursor": "<BASE64_CURSOR>"
      },
      "edges": [
        {
          "cursor": "<BASE64_CURSOR>",
          "node": {
            "id": "<POST_ID>",
            "caption": "<TEXT>"
          }
        }
      ]
    }
  },
  "errors": [
    {
      "message": "Field 'xyz' not found on type Post",
      "locations": [{ "line": 2, "column": 5 }],
      "extensions": {
        "code": "GRAPHQL_VALIDATION_FAILED"
      }
    }
  ]
}
```

---

# 09. Error Handling

FocusGram employs structured error objects across both REST and GraphQL. The frontend centralizes user-facing error strings via `ERROR_MAP` in `src/api/axios.js`.

### 9.1 Central Error Dictionary

| Error Code String | HTTP Status | GraphQL Error Code | Developer Meaning | User-Facing Message |
|---|---|---|---|---|
| `EMAIL_EXISTS` | 409 Conflict | `BAD_USER_INPUT` | Email address already registered | "An account with this email already exists." |
| `INVALID_CREDENTIALS` | 401 Unauthorized | `UNAUTHENTICATED` | Incorrect password or email | "Incorrect email or password." |
| `EMAIL_NOT_VERIFIED` | 403 Forbidden | `FORBIDDEN` | User has not completed email OTP | "Please verify your email first." |
| `ACCOUNT_DEACTIVATED` | 403 Forbidden | `FORBIDDEN` | Account disabled by moderator | "Your account has been deactivated. Contact support." |
| `TOKEN_INVALID_OR_EXPIRED`| 401 / 400 | `UNAUTHENTICATED` | Verification / reset token stale | "This link has expired. Request a new one." |
| `TOKEN_ALREADY_USED` | 400 Bad Request | `BAD_USER_INPUT` | Reset link already consumed | "This link has already been used." |
| `PROFESSIONAL_REQUIRED` | 403 Forbidden | `FORBIDDEN` | Feature gated to professional tier| "This action requires a Professional account." |
| `AUTH_REQUIRED` | 401 Unauthorized | `UNAUTHENTICATED` | No valid session or token | "Please sign in to continue." |
| `ADMIN_REQUIRED` | 403 Forbidden | `FORBIDDEN` | Action requires admin privileges | "You don't have permission to access this page." |
| `NOT_FOUND` | 404 Not Found | `NOT_FOUND` | Requested entity does not exist | "The requested resource was not found." |
| `ONBOARDING_INCOMPLETE` | 403 Forbidden | `FORBIDDEN` | Incomplete onboarding profile | "Please complete onboarding to access this feature." |
| `GRAPHQL_DISABLED` | N/A (Client) | `GRAPHQL_DISABLED` | Feature flag turned off | "GraphQL is disabled via configuration flag." |

### 9.2 REST Error Payload Format
```json
{
  "error": "INVALID_CREDENTIALS",
  "message": "Incorrect email or password.",
  "status": 401
}
```

### 9.3 Android Error Parsing Strategy
```kotlin
// Illustrative Kotlin Error Handler
fun parseApiError(responseBody: String?): String {
    return try {
        val json = JSONObject(responseBody ?: "")
        val code = json.optString("error")
        when (code) {
            "EMAIL_EXISTS" -> "An account with this email already exists."
            "INVALID_CREDENTIALS" -> "Incorrect email or password."
            "EMAIL_NOT_VERIFIED" -> "Please verify your email first."
            else -> json.optString("message", "An unexpected error occurred.")
        }
    } catch (e: Exception) {
        "Network connection error. Please try again."
    }
}
```


---

# 10. REST API Reference: Architecture & Conventions

### 10.1 Scope of the REST Layer
The REST API layer encompasses 135+ distinct endpoints across 15 operational domains. It is the authoritative protocol for:
- All Authentication & Session state machines (Login, Register, OTP, MFA, Recovery, Devices)
- User Profile management and relationship mutations (Follow, Unfollow, Block)
- Academic and Educational services (College Hub, Notes Arena, Syllabi)
- Administrative, Support, and Career applications
- Binary media uploads and asset ingestion
- Real-time event streaming via Server-Sent Events (SSE)

### 10.2 REST Transport Conventions
- **Base URL:** Resolved via `BuildConfig.API_BASE_URL` (appends `/api` if not present).
- **HTTP Methods:**
  - `GET`: Idempotent data retrieval. No side effects.
  - `POST`: Creation of entities, execution of state transitions, or submission of complex commands.
  - `PUT`: Complete idempotent replacement of an existing resource.
  - `PATCH`: Partial update of specified fields on an existing resource.
  - `DELETE`: Removal or soft-deletion of an entity.
- **Content Negotiation:**
  - Standard payloads require `Content-Type: application/json`.
  - File uploads require `Content-Type: multipart/form-data`.
  - SSE connections require `Accept: text/event-stream`.

### 10.3 REST Status Code Conventions
- `200 OK`: Request succeeded. Returned with single entity or list payload.
- `201 Created`: Entity successfully created (e.g. `POST /posts`, `POST /notes`).
- `204 No Content`: Successful deletion or state change with no response body.
- `400 Bad Request`: Validation error, missing required fields, or malformed JSON.
- `401 Unauthorized`: Missing, expired, or malformed Bearer token.
- `403 Forbidden`: Authenticated user lacks permission for the specific resource (e.g., account deactivated, private profile restriction, role requirement).
- `404 Not Found`: Resource ID or route does not exist.
- `409 Conflict`: Unique constraint violation (e.g., email already registered, username taken).
- `422 Unprocessable Entity`: Semantic validation failure (e.g., password fails complexity rules).
- `500 Internal Server Error`: Unhandled server exception. Client should prompt retry.

---

# 11. GraphQL API Reference: Architecture & Protocol

### 11.1 GraphQL Transport Specification
FocusGram hosts a unified GraphQL endpoint powering all high-throughput social interactions.

- **Endpoint URL:** `<API_BASE_URL>/graphql`
- **HTTP Method:** `POST`
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <ACCESS_TOKEN>`
  - `Accept: application/json`
- **Payload Shape:**
  ```json
  {
    "query": "query GetFeed($first: Int, $after: String) { feed(first: $first, after: $after) { ... } }",
    "variables": {
      "first": 10,
      "after": null
    },
    "operationName": "GetFeed"
  }
  ```

### 11.2 Apollo Kotlin Client Integration
Android developers must use **Apollo Kotlin 3.x or 4.x** (`com.apollographql.apollo3`). 

#### Recommended Android Client Factory
```kotlin
// Android ApolloClient Factory
object FocusGramGraphClient {
    fun create(okHttpClient: OkHttpClient, baseUrl: String): ApolloClient {
        val graphqlEndpoint = if (baseUrl.endsWith("/api")) {
            baseUrl.removeSuffix("/api") + "/api/graphql"
        } else {
            "$baseUrl/graphql"
        }

        return ApolloClient.Builder()
            .serverUrl(graphqlEndpoint)
            .okHttpClient(okHttpClient)
            .normalizedCache(
                normalizedCacheFactory = SqlNormalizedCacheFactory("focusgram_apollo.db"),
                cacheKeyGenerator = TypePolicyCacheKeyGenerator
            )
            .build()
    }
}
```

### 11.3 GraphQL Error Specification
GraphQL requests return HTTP 200 even when operations fail with partial or total errors. The client must inspect `response.errors`:
```json
{
  "data": null,
  "errors": [
    {
      "message": "User is not authorized to view this conversation",
      "path": ["directConversation"],
      "extensions": {
        "code": "FORBIDDEN",
        "timestamp": "2026-09-11T12:00:00Z"
      }
    }
  ]
}
```

#### Android Apollo Error Interceptor Pattern
```kotlin
fun <D : Operation.Data> ApolloResponse<D>.getOrThrow(): D {
    if (hasErrors()) {
        val firstError = errors?.firstOrNull()
        val code = firstError?.extensions?.get("code") as? String ?: "GRAPHQL_ERROR"
        throw FocusGramApiException(
            code = code,
            message = firstError?.message ?: "GraphQL Operation Failed"
        )
    }
    return data ?: throw FocusGramApiException("EMPTY_DATA", "Null data payload returned")
}
```

### 11.4 Feature Flag Rollback Protocol (`NEXT_PUBLIC_ENABLE_GRAPHQL`)
The frontend client includes a global kill-switch. When `NEXT_PUBLIC_ENABLE_GRAPHQL` is set to `false`, the client bypasses `/graphql` and immediately routes requests to legacy REST endpoints.
- **Android Implication:** In the Android repository layer, wrap Apollo calls in a repository pattern that falls back to Retrofit REST methods if a remote feature flag disables GraphQL or if `5xx` server errors persist.


---

# 12. Authentication API (REST)

### [REST-001] POST /auth/login
- **Status:** CONFIRMED
- **Feature:** Authentication
- **HTTP Method:** `POST`
- **Route:** `/auth/login`
- **Authentication:** Not required
- **Headers:**
  | Header | Required | Description |
  |---|---|---|
  | `Content-Type` | Yes | `application/json` |
  | `Accept` | Yes | `application/json` |
- **Path Parameters:** None
- **Query Parameters:** None
- **Request Body:**
  ```json
  {
    "email": "<EMAIL>",
    "password": "<PASSWORD>"
  }
  ```
- **Successful Response (Standard 200 OK):**
  ```json
  {
    "access_token": "<ACCESS_TOKEN>",
    "user": {
      "id": "<USER_ID>",
      "email": "<EMAIL>",
      "username": "<USERNAME>",
      "displayName": "<NAME>",
      "account_type": "student",
      "avatar_url": "<CDN_URL>"
    }
  }
  ```
- **Successful Response (MFA Required 200 OK):**
  ```json
  {
    "mfa_required": true,
    "factor_id": "<MFA_FACTOR_ID>"
  }
  ```
- **Response Fields:**
  | Field | Type | Nullable | Description |
  |---|---|---|---|
  | `access_token` | String | Yes (if MFA required) | JWT Bearer access token |
  | `user` | Object | Yes (if MFA required) | Authenticated user profile entity |
  | `mfa_required` | Boolean | Yes | Flag indicating whether 2FA prompt must be displayed |
  | `factor_id` | String | Yes | Challenge factor ID for TOTP verification |
- **Errors:**
  | HTTP Status | Error Code | Meaning |
  |---|---|---|
  | 401 | `INVALID_CREDENTIALS` | Password or email mismatch |
  | 403 | `EMAIL_NOT_VERIFIED` | Account created but email OTP not yet confirmed |
  | 403 | `ACCOUNT_DEACTIVATED` | User account suspended or deleted |
- **Android Integration Notes:** If `mfa_required` is true, save `factor_id` in `AuthViewModel` and navigate to `TwoFactorFragment`. If false, store `access_token` into `EncryptedSharedPreferences`.
- **Used By:** `src/views/auth/Login.jsx`, `src/components/auth/AuthPromptModal.jsx`
- **Related GraphQL Operation:** Target contract specifies `Login` mutation (currently missing from client GraphQL).
- **Source:** `src/views/auth/Login.jsx:53`

---

### [REST-002] POST /auth/logout
- **Status:** CONFIRMED
- **Feature:** Authentication
- **HTTP Method:** `POST`
- **Route:** `/auth/logout`
- **Authentication:** Required (Bearer Token)
- **Headers:**
  | Header | Required | Description |
  |---|---|---|
  | `Authorization` | Yes | `Bearer <ACCESS_TOKEN>` |
- **Request Body:** `{}`
- **Successful Response (200 OK):**
  ```json
  {
    "success": true
  }
  ```
- **Android Integration Notes:** Clear local tokens from `EncryptedSharedPreferences`, clear Apollo normalized cache, and navigate user to `LoginActivity`.
- **Used By:** `src/context/AuthContext.jsx`
- **Source:** `src/context/AuthContext.jsx:160`

---

### [REST-003] POST /auth/refresh
- **Status:** CONFIRMED
- **Feature:** Token Management
- **HTTP Method:** `POST`
- **Route:** `/auth/refresh`
- **Authentication:** Cookie / Refresh Token
- **Headers:**
  | Header | Required | Description |
  |---|---|---|
  | `Cookie` | Yes (Web) | `cpa_token=<SESSION_COOKIE>` |
- **Request Body:** `{}`
- **Successful Response (200 OK):**
  ```json
  {
    "access_token": "<NEW_ACCESS_TOKEN>",
    "user": {
      "id": "<USER_ID>",
      "username": "<USERNAME>"
    }
  }
  ```
- **Response Fields:**
  | Field | Type | Nullable | Description |
  |---|---|---|---|
  | `access_token` | String | No | Refreshed JWT Bearer token |
  | `user` | Object | Yes | Updated user profile |
- **Errors:**
  | HTTP Status | Error Code | Meaning |
  |---|---|---|
  | 401 | `TOKEN_INVALID_OR_EXPIRED` | Refresh token expired or session revoked |
- **Android Integration Notes:** Execute inside OkHttp `Authenticator`. Use a thread-safe Mutex lock so concurrent 401 requests trigger only a single refresh call.
- **Used By:** `src/api/axios.js` (401 response interceptor)
- **Source:** `src/api/axios.js:90`

---

### [REST-004] GET /auth/me
- **Status:** CONFIRMED
- **Feature:** User Identity
- **HTTP Method:** `GET`
- **Route:** `/auth/me`
- **Authentication:** Required (Bearer Token)
- **Headers:**
  | Header | Required | Description |
  |---|---|---|
  | `Authorization` | Yes | `Bearer <ACCESS_TOKEN>` |
- **Successful Response (200 OK):**
  ```json
  {
    "user": {
      "id": "<USER_ID>",
      "email": "<EMAIL>",
      "username": "<USERNAME>",
      "displayName": "<NAME>",
      "account_type": "student",
      "avatar_url": "<CDN_URL>",
      "is_verified": true,
      "is_private": false
    }
  }
  ```
- **Errors:** 401 Unauthorized (`AUTH_REQUIRED`)
- **Android Integration Notes:** Call on app startup to revalidate stored token and populate `SessionState`.
- **Used By:** `src/context/AuthContext.jsx`, `src/components/stories/AddToSnippetModal.jsx`
- **Source:** `src/context/AuthContext.jsx:75`

---

### [REST-005] POST /auth/register/start
- **Status:** CONFIRMED
- **Feature:** Registration Onboarding
- **HTTP Method:** `POST`
- **Route:** `/auth/register/start`
- **Authentication:** Not required
- **Request Body:**
  ```json
  {
    "email": "<USER_EMAIL>"
  }
  ```
- **Successful Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "OTP verification code dispatched to email"
  }
  ```
- **Errors:** 409 Conflict (`EMAIL_EXISTS`)
- **Used By:** `src/views/auth/RegisterFlow.jsx`
- **Source:** `src/views/auth/RegisterFlow.jsx:145`

---

### [REST-006] POST /auth/verify-email-otp
- **Status:** CONFIRMED
- **Feature:** Registration Onboarding
- **HTTP Method:** `POST`
- **Route:** `/auth/verify-email-otp`
- **Authentication:** Not required
- **Request Body:**
  ```json
  {
    "email": "<USER_EMAIL>",
    "otp": "123456"
  }
  ```
- **Successful Response (200 OK):**
  ```json
  {
    "verified": true,
    "session_token": "<INTERMEDIATE_SESSION_TOKEN>"
  }
  ```
- **Errors:** 400 Bad Request (`OTP_INVALID`, `OTP_EXPIRED`)
- **Used By:** `src/views/auth/RegisterFlow.jsx`
- **Source:** `src/views/auth/RegisterFlow.jsx:180`

---

### [REST-007] GET /auth/register/username-available
- **Status:** CONFIRMED
- **Feature:** Registration Onboarding
- **HTTP Method:** `GET`
- **Route:** `/auth/register/username-available`
- **Query Parameters:**
  | Parameter | Type | Required | Description |
  |---|---|---|---|
  | `username` | String | Yes | Handle to check |
- **Successful Response (200 OK):**
  ```json
  {
    "available": true
  }
  ```
- **Android Integration Notes:** Connect to `StateFlow` debounce operator (300ms) on username input field.
- **Used By:** `src/views/auth/RegisterFlow.jsx`
- **Source:** `src/views/auth/RegisterFlow.jsx:215`

---

### [REST-008] PATCH /auth/register/identity
- **Status:** CONFIRMED
- **Feature:** Registration Onboarding
- **HTTP Method:** `PATCH`
- **Route:** `/auth/register/identity`
- **Request Body:**
  ```json
  {
    "username": "<USERNAME>",
    "fullName": "<FULL_NAME>",
    "password": "<PASSWORD>"
  }
  ```
- **Successful Response (200 OK):**
  ```json
  {
    "success": true,
    "step": "profile"
  }
  ```
- **Used By:** `src/views/auth/RegisterFlow.jsx`
- **Source:** `src/views/auth/RegisterFlow.jsx:250`

---

### [REST-009] PATCH /auth/register/account-type
- **Status:** CONFIRMED
- **Feature:** Registration Onboarding
- **HTTP Method:** `PATCH`
- **Route:** `/auth/register/account-type`
- **Request Body:**
  ```json
  {
    "account_type": "student"
  }
  ```
- **Used By:** `src/views/auth/RegisterFlow.jsx`
- **Source:** `src/views/auth/RegisterFlow.jsx:310`

---

### [REST-010] PATCH /auth/register/interests
- **Status:** CONFIRMED
- **Feature:** Registration Onboarding
- **HTTP Method:** `PATCH`
- **Route:** `/auth/register/interests`
- **Request Body:**
  ```json
  {
    "interests": ["Android", "Kotlin", "Web Development", "AI"]
  }
  ```
- **Used By:** `src/views/auth/RegisterFlow.jsx`
- **Source:** `src/views/auth/RegisterFlow.jsx:340`

---

### [REST-011] POST /auth/register/parental-consent
- **Status:** CONFIRMED
- **Feature:** Minor Consent / DPDP Compliance
- **HTTP Method:** `POST`
- **Route:** `/auth/register/parental-consent`
- **Request Body:**
  ```json
  {
    "guardianEmail": "<GUARDIAN_EMAIL>",
    "minorAge": 16
  }
  ```
- **Successful Response (200 OK):**
  ```json
  {
    "consent_requested": true,
    "message": "Consent authorization sent to guardian"
  }
  ```
- **Used By:** `src/views/auth/RegisterFlow.jsx`
- **Source:** `src/views/auth/RegisterFlow.jsx:370`

---

### [REST-012] POST /auth/register/complete
- **Status:** CONFIRMED
- **Feature:** Registration Onboarding
- **HTTP Method:** `POST`
- **Route:** `/auth/register/complete`
- **Request Body:** `{}`
- **Successful Response (200 OK):**
  ```json
  {
    "access_token": "<ACCESS_TOKEN>",
    "user": {
      "id": "<USER_ID>",
      "username": "<USERNAME>",
      "account_type": "student"
    }
  }
  ```
- **Used By:** `src/views/auth/RegisterFlow.jsx`
- **Source:** `src/views/auth/RegisterFlow.jsx:410`

---

### [REST-013] POST /auth/forgot-password
- **Status:** CONFIRMED
- **Feature:** Password Recovery
- **HTTP Method:** `POST`
- **Route:** `/auth/forgot-password`
- **Request Body:**
  ```json
  {
    "email": "<USER_EMAIL>"
  }
  ```
- **Successful Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Password reset code sent"
  }
  ```
- **Used By:** `src/views/auth/ForgotPassword.jsx`
- **Source:** `src/views/auth/ForgotPassword.jsx:45`

---

### [REST-014] POST /auth/verify-otp
- **Status:** CONFIRMED
- **Feature:** Password Recovery
- **HTTP Method:** `POST`
- **Route:** `/auth/verify-otp`
- **Request Body:**
  ```json
  {
    "email": "<USER_EMAIL>",
    "otp": "123456",
    "type": "recovery"
  }
  ```
- **Successful Response (200 OK):**
  ```json
  {
    "verified": true,
    "reset_token": "<PASSWORD_RESET_TOKEN>"
  }
  ```
- **Used By:** `src/views/auth/RecoveryFlow.jsx`
- **Source:** `src/views/auth/RecoveryFlow.jsx:82`

---

### [REST-015] POST /auth/reset-password
- **Status:** CONFIRMED
- **Feature:** Password Recovery
- **HTTP Method:** `POST`
- **Route:** `/auth/reset-password`
- **Request Body:**
  ```json
  {
    "token": "<PASSWORD_RESET_TOKEN>",
    "password": "<NEW_PASSWORD>",
    "confirmPassword": "<NEW_PASSWORD>"
  }
  ```
- **Successful Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Password has been successfully updated"
  }
  ```
- **Used By:** `src/views/auth/ResetPassword.jsx`, `src/views/auth/RecoveryFlow.jsx`
- **Source:** `src/views/auth/ResetPassword.jsx:75`

---

# 13. User & Profile API (REST)

### [REST-016] GET /users/:id
- **Status:** CONFIRMED
- **Feature:** User Profile
- **HTTP Method:** `GET`
- **Route:** `/users/{id}`
- **Authentication:** Optional
- **Path Parameters:**
  | Parameter | Type | Required | Description |
  |---|---|---|---|
  | `id` | String | Yes | User UUID |
- **Successful Response (200 OK):**
  ```json
  {
    "user": {
      "id": "<USER_ID>",
      "username": "<USERNAME>",
      "displayName": "<NAME>",
      "avatar_url": "<CDN_URL>",
      "bio": "Android Developer & Open Source Contributor",
      "website": "https://example.com",
      "account_type": "professional",
      "is_verified": true,
      "is_private": false,
      "followers_count": 128,
      "following_count": 84,
      "posts_count": 19
    }
  }
  ```
- **Used By:** `src/views/PublicProfile.jsx`
- **Source:** `src/views/PublicProfile.jsx:88`

---

### [REST-017] GET /users/:username/profile
- **Status:** CONFIRMED
- **Feature:** User Profile
- **HTTP Method:** `GET`
- **Route:** `/users/{username}/profile`
- **Authentication:** Optional
- **Path Parameters:** `username` (String)
- **Successful Response (200 OK):** Returns `{ profile, stats, posts }`
- **Used By:** `src/views/PublicProfile.jsx`
- **Source:** `src/views/PublicProfile.jsx:120`

---

### [REST-018] PATCH /users/:id
- **Status:** CONFIRMED
- **Feature:** Profile Settings
- **HTTP Method:** `PATCH`
- **Route:** `/users/{id}`
- **Authentication:** Required (Bearer Token)
- **Request Body:**
  ```json
  {
    "name": "<NAME>",
    "bio": "<BIO>",
    "location": "<LOCATION>",
    "website": "<URL>",
    "github_username": "<GITHUB_HANDLE>"
  }
  ```
- **Used By:** `src/views/Settings.jsx`
- **Source:** `src/views/Settings.jsx:735`

---

### [REST-019] GET /users/search
- **Status:** CONFIRMED
- **Feature:** User Discovery
- **HTTP Method:** `GET`
- **Route:** `/users/search`
- **Query Parameters:** `q` (String), `limit` (Int)
- **Successful Response (200 OK):** `{ "users": [...] }`
- **Used By:** `src/views/SearchPage.jsx`
- **Source:** `src/views/SearchPage.jsx:85`

---

# 14. Follow & Privacy API (REST)

### [REST-020] POST /users/:id/follow
- **Status:** CONFIRMED
- **Feature:** Social Relationships
- **HTTP Method:** `POST`
- **Route:** `/users/{id}/follow`
- **Authentication:** Required (Bearer Token)
- **Successful Response (200 OK):**
  ```json
  {
    "following": true,
    "status": "following"
  }
  ```
  *(Note: If target is private, returns `"status": "requested"` and `"following": false`)*
- **Used By:** `src/views/PublicProfile.jsx`, `src/views/Social.jsx`
- **Source:** `src/views/PublicProfile.jsx:178`

---

### [REST-021] POST /users/:id/unfollow
- **Status:** CONFIRMED
- **Feature:** Social Relationships
- **HTTP Method:** `POST`
- **Route:** `/users/{id}/unfollow`
- **Authentication:** Required (Bearer Token)
- **Successful Response (200 OK):**
  ```json
  {
    "following": false,
    "status": "not_following"
  }
  ```
- **Used By:** `src/views/PublicProfile.jsx`
- **Source:** `src/views/PublicProfile.jsx:195`

---

### [REST-022] GET /users/follow-requests
- **Status:** CONFIRMED
- **Feature:** Follow Requests
- **HTTP Method:** `GET`
- **Route:** `/users/follow-requests`
- **Authentication:** Required (Bearer Token)
- **Successful Response (200 OK):**
  ```json
  {
    "requests": [
      {
        "id": "<REQUEST_ID>",
        "user": {
          "id": "<SENDER_ID>",
          "username": "<USERNAME>",
          "avatar_url": "<CDN_URL>"
        },
        "created_at": "2026-09-11T10:00:00Z"
      }
    ]
  }
  ```
- **Used By:** `src/views/Notifications.jsx`
- **Source:** `src/views/Notifications.jsx:92`

---

### [REST-023] POST /users/follow-requests/:id/accept
- **Status:** CONFIRMED
- **Feature:** Follow Requests
- **HTTP Method:** `POST`
- **Route:** `/users/follow-requests/{id}/accept`
- **Authentication:** Required (Bearer Token)
- **Successful Response (200 OK):** `{ "success": true }`
- **Used By:** `src/views/Notifications.jsx`
- **Source:** `src/views/Notifications.jsx:130`

---

### [REST-024] POST /users/follow-requests/:id/reject
- **Status:** CONFIRMED
- **Feature:** Follow Requests
- **HTTP Method:** `POST`
- **Route:** `/users/follow-requests/{id}/reject`
- **Authentication:** Required (Bearer Token)
- **Successful Response (200 OK):** `{ "success": true }`
- **Used By:** `src/views/Notifications.jsx`
- **Source:** `src/views/Notifications.jsx:145`

---

### [REST-025] POST /users/:id/block
- **Status:** CONFIRMED
- **Feature:** User Safety
- **HTTP Method:** `POST`
- **Route:** `/users/{id}/block`
- **Authentication:** Required (Bearer Token)
- **Successful Response (200 OK):** `{ "blocked": true }`
- **Used By:** `src/views/PublicProfile.jsx`
- **Source:** `src/views/PublicProfile.jsx:230`

---

# 15. Feed & Posts API (GraphQL & REST)

### [GQL-Q01] GetFeed
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Fetches the main social feed with Relay-style cursor pagination.
- **Variables:**
  | Variable | GraphQL Type | Required | Description |
  |---|---|---|---|
  | `first` | `Int` | No | Number of items to fetch (default: 10) |
  | `after` | `String` | No | Cursor string from previous `endCursor` |
  | `filter` | `PostFilterInput` | No | Filter criteria `{ tag: String, college: String }` |
- **Operation:**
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
- **Response Shape:**
  ```json
  {
    "data": {
      "feed": {
        "pageInfo": {
          "hasNextPage": true,
          "endCursor": "eyJpZCI6IjEyMyIsImNyZWF0ZWRfYXQiOiIyMDI2In0="
        },
        "edges": [
          {
            "cursor": "eyJpZCI6IjEyMyIsImNyZWF0ZWRfYXQiOiIyMDI2In0=",
            "node": {
              "id": "<POST_ID>",
              "caption": "First post on FocusGram!",
              "slug": "first-post",
              "viewCount": 240,
              "clapCount": 54,
              "createdAt": "2026-09-11T12:00:00Z",
              "mediaUrls": ["<CDN_BASE_URL>/uploads/posts/sample.webp"],
              "author": {
                "id": "<AUTHOR_ID>",
                "username": "sarah_dev",
                "displayName": "Sarah Connor",
                "avatarUrl": "<CDN_BASE_URL>/avatars/sarah.jpg",
                "accountType": "creator",
                "isVerified": true,
                "isFollowing": false
              },
              "viewerContext": {
                "hasClapped": false,
                "hasSaved": false
              }
            }
          }
        ]
      }
    }
  }
  ```
- **Android Integration Notes:** Bind `endCursor` to Paging 3 `PagingSource<String, PostNode>`. Use `SqlNormalizedCache` for offline caching.
- **REST Fallback Endpoint:** `GET /posts?page=:p&limit=:l`
- **Source:** `src/api/graphql.js:155`

---

### [GQL-M05] ClapPost
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Increments or toggles claps on a post.
- **Variables:** `id` (`ID!`)
- **Operation:**
  ```graphql
  mutation ClapPost($id: ID!) {
    clapPost(id: $id) {
      id
      clapCount
      hasClapped
    }
  }
  ```
- **REST Fallback Endpoint:** `POST /posts/:id/clap`
- **Source:** `src/api/graphql.js:460`

---

### [GQL-M06] UnclapPost
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Removes active user claps from a post.
- **Variables:** `id` (`ID!`)
- **Operation:**
  ```graphql
  mutation UnclapPost($id: ID!) {
    unclapPost(id: $id) {
      id
      clapCount
      hasClapped
    }
  }
  ```
- **REST Fallback Endpoint:** `DELETE /posts/:id/clap`
- **Source:** `src/api/graphql.js:475`

---

### [REST-036] POST /posts
- **Status:** CONFIRMED
- **Feature:** Post Publishing
- **HTTP Method:** `POST`
- **Route:** `/posts`
- **Authentication:** Required (Bearer Token)
- **Request Body:**
  ```json
  {
    "caption": "<TEXT>",
    "media_urls": ["<CDN_URL_1>", "<CDN_URL_2>"],
    "tags": ["mobile", "android"],
    "github_repo_url": "https://github.com/example/repo"
  }
  ```
- **Successful Response (201 Created):** `{ "post": { "id": "<POST_ID>", "caption": "..." } }`
- **Used By:** `src/views/NewPost.jsx`
- **Source:** `src/views/NewPost.jsx:320`

---

# 16. Stories API (GraphQL & REST)

### [GQL-Q04] GetStories
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Retrieves active stories from followed accounts and creators.
- **Operation:**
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
- **REST Fallback:** `GET /stories`
- **Source:** `src/api/graphql.js:230`

---

### [GQL-M09] CreateStory
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Publishes a new ephemeral story record following binary upload.
- **Variables:** `input` (`CreateStoryInput!`: `{ mediaUrl: String!, caption: String, duration: Int }`)
- **Operation:**
  ```graphql
  mutation CreateStory($input: CreateStoryInput!) {
    createStory(input: $input) {
      id
      mediaUrl
      caption
      duration
      createdAt
      expiresAt
    }
  }
  ```
- **REST Fallback:** `POST /stories`
- **Source:** `src/api/graphql.js:510`

---

### [GQL-M10] DeleteStory
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Deletes an active story created by the user.
- **Variables:** `id` (`ID!`)
- **Operation:**
  ```graphql
  mutation DeleteStory($id: ID!) {
    deleteStory(id: $id) {
      success
    }
  }
  ```
- **REST Fallback:** `DELETE /stories/:id`
- **Source:** `src/api/graphql.js:525`

---

# 17. Videos API (GraphQL & REST)

### [GQL-Q10] GetVideos
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Fetches categorized standard video tutorials and lectures.
- **Variables:** `filter` (`VideoFilterInput`), `first` (`Int`), `after` (`String`)
- **Operation:**
  ```graphql
  query GetVideos($filter: VideoFilterInput, $first: Int, $after: String) {
    videos(filter: $filter, first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        cursor
        node {
          id
          title
          description
          videoUrl
          thumbnailUrl
          duration
          viewCount
          likeCount
          createdAt
          creator {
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
- **REST Fallback:** `GET /videos`
- **Source:** `src/api/graphql.js:315`

---

### [GQL-M01] ToggleVideoLike
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Likes or unlikes a video.
- **Variables:** `id` (`ID!`)
- **Operation:**
  ```graphql
  mutation ToggleVideoLike($id: ID!) {
    toggleVideoLike(id: $id) {
      id
      isLiked
      likeCount
    }
  }
  ```
- **REST Fallback:** `POST /videos/:id/like`
- **Source:** `src/api/graphql.js:410`

---

### [GQL-M02] ToggleVideoSave
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Saves/bookmarks or removes a video from bookmarks.
- **Variables:** `id` (`ID!`)
- **Operation:**
  ```graphql
  mutation ToggleVideoSave($id: ID!) {
    toggleVideoSave(id: $id) {
      id
      isSaved
    }
  }
  ```
- **REST Fallback:** `POST /videos/:id/save`
- **Source:** `src/api/graphql.js:425`

---

# 18. Shorts API (GraphQL & REST)

### [GQL-Q09] GetShorts
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Fetches high-velocity vertical short-form video stream.
- **Variables:**
  | Variable | GraphQL Type | Required | Description |
  |---|---|---|---|
  | `category` | `String` | No | Category filter (e.g. "code", "design") |
  | `first` | `Int` | No | Page size (typically 5 to 10 for video preloading) |
  | `after` | `String` | No | Cursor string |
- **Operation:**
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
            isFollowing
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
- **Android Integration Notes:** Pre-cache video media URLs using Media3 / ExoPlayer `SimpleCache` ahead of page scroll.
- **REST Fallback:** `GET /shorts?category=:cat&cursor=:c`
- **Source:** `src/api/graphql.js:290`


---

# 19. Search & Explore API (GraphQL & REST)

### [GQL-Q05] SearchExplore
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Combined search query returning matched posts, users, and tags.
- **Variables:** `query` (`String!`), `limit` (`Int`), `offset` (`Int`)
- **Operation:**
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
- **REST Fallback:** `GET /search?q=:query`
- **Source:** `src/api/graphql.js:250`

---

### [GQL-Q07] SearchSuggestions
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Instant autocomplete search suggestions.
- **Variables:** `query` (`String!`)
- **Operation:**
  ```graphql
  query SearchSuggestions($query: String!) {
    searchSuggestions(query: $query)
  }
  ```
- **REST Fallback:** `GET /search/suggestions?q=:query`
- **Source:** `src/api/graphql.js:275`

---

### [GQL-Q08] SearchCreators
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Dedicated creator directory search filtered by account type.
- **Variables:** `query` (`String`), `accountType` (`AccountType`), `limit` (`Int`)
- **Operation:**
  ```graphql
  query SearchCreators($query: String, $accountType: AccountType, $limit: Int) {
    searchCreators(query: $query, accountType: $accountType, limit: $limit) {
      id
      username
      displayName
      avatarUrl
      accountType
      isVerified
      followersCount
    }
  }
  ```
- **REST Fallback:** `GET /users/search?account_type=:type`
- **Source:** `src/api/graphql.js:285`

---

# 20. Comments & Reactions API (GraphQL & REST)

### [GQL-Q14] GetPostComments
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Retrieves paginated comments for a post.
- **Variables:** `postId` (`ID!`), `first` (`Int`), `after` (`String`)
- **Operation:**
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
- **REST Fallback:** `GET /posts/:id/comments`
- **Source:** `src/api/graphql.js:345`

---

### [GQL-M07] AddPostComment
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Adds a new comment or nested reply to a post.
- **Variables:** `postId` (`ID!`), `input` (`CommentInput!`: `{ text: String!, parentId: ID }`)
- **Operation:**
  ```graphql
  mutation AddPostComment($postId: ID!, $input: CommentInput!) {
    addPostComment(postId: $postId, input: $input) {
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
  ```
- **REST Fallback:** `POST /posts/:id/comments`
- **Source:** `src/api/graphql.js:485`

---

### [GQL-M08] DeletePostComment
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Deletes a comment owned by user or post author.
- **Variables:** `postId` (`ID!`), `commentId` (`ID!`)
- **Operation:**
  ```graphql
  mutation DeletePostComment($postId: ID!, $commentId: ID!) {
    deletePostComment(postId: $postId, commentId: $commentId) {
      success
    }
  }
  ```
- **REST Fallback:** `DELETE /posts/:id/comments/:commentId`
- **Source:** `src/api/graphql.js:498`

---

### [GQL-Q13] GetVideoComments
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Retrieves comments for standard and short videos.
- **Variables:** `videoId` (`ID!`), `limit` (`Int`), `offset` (`Int`)
- **REST Fallback:** `GET /videos/:id/comments`
- **Source:** `src/api/graphql.js:335`

---

### [GQL-M03] AddVideoComment
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Comments on a video.
- **Variables:** `videoId` (`ID!`), `input` (`VideoCommentInput!`: `{ text: String! }`)
- **REST Fallback:** `POST /videos/:id/comments`
- **Source:** `src/api/graphql.js:435`

---

### [GQL-M04] ToggleVideoCommentLike
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Likes/unlikes a specific video comment.
- **Variables:** `commentId` (`ID!`)
- **REST Fallback:** `POST /videos/comments/:id/like`
- **Source:** `src/api/graphql.js:448`

---

# 21. Direct Messaging API (GraphQL & REST)

### [GQL-Q15] DirectInbox
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Fetches the user's direct messaging inbox with delta timestamp synchronization.
- **Variables:**
  | Variable | GraphQL Type | Required | Description |
  |---|---|---|---|
  | `since` | `String` | No | ISO 8601 timestamp for delta fetching |
- **Operation:**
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
- **Android Integration Notes:** Store the latest message `createdAt` as `lastSyncTimestamp`. Pass this timestamp as `$since` on recurring polls (e.g. every 5–10s when chat is active).
- **REST Fallback:** `GET /direct/inbox?since=:ts`
- **Source:** `src/api/graphql.js:360`

---

### [GQL-Q16] DirectRequests
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Lists pending inbound message requests from accounts not currently connected.
- **Operation:**
  ```graphql
  query DirectRequests {
    directRequests {
      id
      createdAt
      sender {
        id
        username
        displayName
        avatarUrl
      }
      previewText
    }
  }
  ```
- **REST Fallback:** `GET /direct/requests`
- **Source:** `src/api/graphql.js:375`

---

### [GQL-Q17] DirectConversation
- **Type:** Query
- **Status:** CONFIRMED
- **Purpose:** Retrieves paginated historical messages within a single conversation thread.
- **Variables:** `id` (`ID!`), `after` (`String`), `before` (`String`), `limit` (`Int`)
- **Operation:**
  ```graphql
  query DirectConversation($id: ID!, $after: String, $before: String, $limit: Int) {
    directConversation(id: $id, after: $after, before: $before, limit: $limit) {
      id
      participant {
        id
        username
        displayName
        avatarUrl
      }
      messages {
        id
        conversationId
        text
        mediaUrl
        createdAt
        sender {
          id
          username
        }
      }
    }
  }
  ```
- **REST Fallback:** `GET /direct/conversations/:id`
- **Source:** `src/api/graphql.js:388`

---

### [GQL-M11] SendDirectMessage
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Sends a text message or media attachment into an active conversation.
- **Variables:** `conversationId` (`ID!`), `input` (`SendMessageInput!`: `{ text: String, mediaUrl: String }`)
- **Operation:**
  ```graphql
  mutation SendDirectMessage($conversationId: ID!, $input: SendMessageInput!) {
    sendDirectMessage(conversationId: $conversationId, input: $input) {
      id
      conversationId
      text
      mediaUrl
      createdAt
      sender {
        id
        username
      }
    }
  }
  ```
- **REST Fallback:** `POST /direct/conversations/:id/messages`
- **Source:** `src/api/graphql.js:535`

---

### [GQL-M12] StartDirectMessage
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Initiates a new conversation thread with another user.
- **Variables:** `input` (`StartDirectMessageInput!`: `{ recipientId: ID!, text: String }`)
- **REST Fallback:** `POST /direct/start`
- **Source:** `src/api/graphql.js:548`

---

### [GQL-M13] RespondMessageRequest
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Accepts or rejects an incoming message request.
- **Variables:** `requestId` (`ID!`), `status` (`RequestStatus!`: `ACCEPTED` | `REJECTED`)
- **REST Fallback:** `POST /direct/requests/:id/respond`
- **Source:** `src/api/graphql.js:560`

---

### [GQL-M14] DeleteDirectConversation
- **Type:** Mutation
- **Status:** CONFIRMED
- **Purpose:** Deletes an entire conversation thread.
- **Variables:** `conversationId` (`ID!`)
- **REST Fallback:** `DELETE /direct/conversations/:id`
- **Source:** `src/api/graphql.js:572`

---

# 22. Settings API (REST)

All Settings endpoints require `Authorization: Bearer <ACCESS_TOKEN>`.

### [REST-063] GET /auth/devices
- **Status:** CONFIRMED
- **Feature:** Session Security
- **HTTP Method:** `GET`
- **Route:** `/auth/devices`
- **Successful Response (200 OK):**
  ```json
  {
    "devices": [
      {
        "id": "<DEVICE_UUID>",
        "user_agent": "FocusGram-Android/1.0.0 (Pixel 8)",
        "ip": "<IP_ADDRESS>",
        "last_active": "2026-09-11T12:00:00Z",
        "is_current": true
      }
    ]
  }
  ```
- **Used By:** `src/views/Settings.jsx:510`

---

### [REST-064] DELETE /auth/devices/:id
- **Status:** CONFIRMED
- **Feature:** Session Security
- **HTTP Method:** `DELETE`
- **Route:** `/auth/devices/{id}`
- **Path Parameters:** `id` (Device UUID)
- **Successful Response (200 OK):** `{ "success": true }`
- **Used By:** `src/views/Settings.jsx:535`

---

### [REST-065] POST /auth/logout-all
- **Status:** CONFIRMED
- **Feature:** Global Session Revocation
- **HTTP Method:** `POST`
- **Route:** `/auth/logout-all`
- **Successful Response (200 OK):** `{ "success": true, "count": 3 }`
- **Used By:** `src/views/Settings.jsx:560`

---

### [REST-066] POST /auth/change-password
- **Status:** CONFIRMED
- **Feature:** Password Management
- **HTTP Method:** `POST`
- **Route:** `/auth/change-password`
- **Request Body:**
  ```json
  {
    "currentPassword": "<OLD_PASSWORD>",
    "newPassword": "<NEW_PASSWORD>"
  }
  ```
- **Successful Response (200 OK):** `{ "success": true }`
- **Used By:** `src/views/Settings.jsx:580`

---

### [REST-067] GET /notifications/settings
- **Status:** CONFIRMED
- **Feature:** Notification Preferences
- **HTTP Method:** `GET`
- **Route:** `/notifications/settings`
- **Successful Response (200 OK):**
  ```json
  {
    "email_notifications": true,
    "push_notifications": true,
    "direct_messages": true,
    "comments": true,
    "claps": true
  }
  ```
- **Used By:** `src/views/Settings.jsx:610`

---

### [REST-068] PATCH /notifications/settings
- **Status:** CONFIRMED
- **Feature:** Notification Preferences
- **HTTP Method:** `PATCH`
- **Route:** `/notifications/settings`
- **Request Body:** `{ "push_notifications": false }`
- **Successful Response (200 OK):** `{ "success": true, "settings": { ... } }`
- **Used By:** `src/views/Settings.jsx:625`

---

### [REST-069] GET /users/blocked
- **Status:** CONFIRMED
- **Feature:** Privacy Settings
- **HTTP Method:** `GET`
- **Route:** `/users/blocked`
- **Successful Response (200 OK):** `{ "blocked_users": [...] }`
- **Used By:** `src/views/Settings.jsx:670`

---

### [REST-070] POST /users/:id/unblock
- **Status:** CONFIRMED
- **Feature:** Privacy Settings
- **HTTP Method:** `POST`
- **Route:** `/users/{id}/unblock`
- **Successful Response (200 OK):** `{ "blocked": false }`
- **Used By:** `src/views/Settings.jsx:690`

---

# 23. Consent / DPDP API (REST)

FocusGram adheres to Digital Personal Data Protection (DPDP) regulatory guidelines for minor accounts.

### [REST-073] POST /auth/register/parental-consent
- **Status:** CONFIRMED
- **Feature:** Minor Consent / DPDP
- **HTTP Method:** `POST`
- **Route:** `/auth/register/parental-consent`
- **Authentication:** Optional / Registration Session
- **Request Body:**
  ```json
  {
    "guardianEmail": "<GUARDIAN_EMAIL>",
    "minorAge": 16
  }
  ```
- **Successful Response (200 OK):**
  ```json
  {
    "consent_requested": true,
    "message": "Verification email dispatched to legal guardian"
  }
  ```
- **Android Integration Notes:** If user inputs date of birth indicating age < 18 during onboarding, this step is strictly enforced before `/auth/register/complete`.
- **Used By:** `src/views/auth/RegisterFlow.jsx:370`

---

# 24. Media & Upload API (REST)

The media upload pipeline handles images, video clips, and document attachments via multipart requests.

### [REST-076] POST /upload/media
- **Status:** CONFIRMED
- **Feature:** General Media Ingestion
- **HTTP Method:** `POST`
- **Route:** `/upload/media`
- **Authentication:** Required (Bearer Token)
- **Content-Type:** `multipart/form-data`
- **Multipart Form Fields:**
  | Field Name | Type | Required | Description |
  |---|---|---|---|
  | `file` | File / Binary | Yes | Image or video file |
  | `type` | String | No | Resource type (`post`, `document`, `attachment`) |
- **Supported MIME Types:** `image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/webm`
- **Successful Response (200 OK):**
  ```json
  {
    "url": "<CDN_BASE_URL>/uploads/media/uuid-12345.webp",
    "key": "uploads/media/uuid-12345.webp",
    "media_type": "image/webp",
    "width": 1080,
    "height": 1080
  }
  ```
- **Android Integration Notes:** Use OkHttp `MultipartBody.Part` with `ProgressRequestBody` to provide upload progress notifications.
- **Used By:** `src/views/NewPost.jsx:180`, `src/views/Settings.jsx:420`

---

### [REST-077] POST /upload/avatar
- **Status:** CONFIRMED
- **Feature:** Profile Avatar Upload
- **HTTP Method:** `POST`
- **Route:** `/upload/avatar`
- **Authentication:** Required (Bearer Token)
- **Content-Type:** `multipart/form-data`
- **Multipart Form Fields:** `file` (Image binary, max 5MB)
- **Successful Response (200 OK):**
  ```json
  {
    "avatar_url": "<CDN_BASE_URL>/avatars/user-123.jpg",
    "user": {
      "id": "<USER_ID>",
      "avatar_url": "<CDN_BASE_URL>/avatars/user-123.jpg"
    }
  }
  ```
- **Used By:** `src/views/Settings.jsx:450`

---

### [REST-078] POST /upload/story
- **Status:** CONFIRMED
- **Feature:** Story Upload
- **HTTP Method:** `POST`
- **Route:** `/upload/story`
- **Authentication:** Required (Bearer Token)
- **Content-Type:** `multipart/form-data`
- **Multipart Form Fields:**
  | Field Name | Type | Required | Description |
  |---|---|---|---|
  | `file` | File / Binary | Yes | Vertical image or short video |
  | `duration` | Integer | Yes | Story display duration in seconds (5–30s) |
- **Successful Response (200 OK):**
  ```json
  {
    "url": "<CDN_BASE_URL>/stories/story-999.mp4",
    "duration": 15,
    "media_type": "video/mp4"
  }
  ```
- **Used By:** `src/components/stories/CreateStoryModal.jsx:75`

---

### [REST-079] POST /api/upload/media (Next.js Internal Route)
- **Status:** LEGACY / WEB-ONLY PROXY
- **Route:** `/api/upload/media`
- **Purpose:** Server-side proxy in Next.js that validates PDF MIME types and forwards files to `/upload/media` using cookie credentials.
- **Android Recommendation:** Android clients **must NOT call `/api/upload/media`**. Call `POST /upload/media` directly.


---

# 25. Pagination Protocols

FocusGram utilizes four distinct pagination strategies depending on the domain and transport protocol.

```
+------------------------------------------------------------------------------------+
|                               PAGINATION TAXONOMY                                  |
+------------------------------------------------------------------------------------+
  1. RELAY CURSOR PAGINATION (GraphQL Feed, Posts, Shorts, Comments)
     Variables: `first: Int, after: String`
     Response:  `pageInfo { hasNextPage, endCursor }, edges { cursor, node }`

  2. OFFSET-BASED PAGINATION (GraphQL Search, Video Comments)
     Variables: `limit: Int, offset: Int`
     Response:  Flat arrays, calculated offsets

  3. PAGE/LIMIT NUMBERING (REST Fallbacks, Notes, Articles)
     Query:     `?page=1&limit=20`
     Response:  `{ data: [...], total: 150, page: 1, hasMore: true }`

  4. DELTA TIMESTAMP CURSOR (Direct Messaging & Sync)
     Query/Var: `since: String (ISO 8601)`
     Response:  Only records updated AFTER `since` timestamp
```

### 25.1 Relay Connection Cursors (Primary GraphQL Pattern)
Applied to `GetFeed`, `GetShorts`, `GetVideos`, `GetPostComments`:
- **Initial Request:** Set `first: 10`, `after: null`.
- **Subsequent Requests:** Read `data.feed.pageInfo.endCursor`. If `hasNextPage` is `true`, pass `endCursor` as `after`.
- **Android Paging 3 Implementation:**
  ```kotlin
  class FeedPagingSource(
      private val apolloClient: ApolloClient
  ) : PagingSource<String, PostNode>() {
      override suspend fun load(params: LoadParams<String>): LoadResult<String, PostNode> {
          val cursor = params.key
          val response = apolloClient.query(GetFeedQuery(first = Optional.present(params.loadSize), after = Optional.presentIfNotNull(cursor))).execute()
          val feed = response.data?.feed ?: return LoadResult.Page(emptyList(), null, null)
          val nodes = feed.edges.mapNotNull { it?.node }
          val nextKey = if (feed.pageInfo.hasNextPage) feed.pageInfo.endCursor else null
          return LoadResult.Page(data = nodes, prevKey = null, nextKey = nextKey)
      }
      override fun getRefreshKey(state: PagingState<String, PostNode>): String? = null
  }
  ```

### 25.2 Delta Timestamp Cursor (Direct Messaging)
Applied to `DirectInbox` and `GET /direct/inbox`:
- Avoids fetching complete message histories on poll cycles.
- Client passes `since = "2026-09-11T12:00:00Z"`.
- Backend returns only conversations and messages modified since that timestamp.

---

# 26. Complete Token Lifecycle Specification

### 26.1 Token Storage Expectations
- **Access Token:** Must be stored in **EncryptedSharedPreferences** backed by the Android Keystore (`MasterKey.DEFAULT_AES256_GCM_SPEC`).
- **Session Cookie / Refresh Token:** The web client relies on the HTTP-only cookie `cpa_token`. On Android, the OkHttp client must maintain a persistent `CookieJar` or handle the `cpa_token` cookie across app restarts.

### 26.2 Automatic 401 Refresh & Mutex State Machine
When multiple network requests fail concurrently with HTTP 401, they must NOT all trigger separate refresh requests. This would cause a race condition, invalidating the session.

```kotlin
// OkHttp Authenticator with Concurrency Mutex
class TokenRefreshAuthenticator(
    private val tokenManager: TokenManager,
    private val authService: AuthRetrofitService
) : Authenticator {
    private val refreshMutex = Mutex()

    override fun authenticate(route: Route?, response: Response): Request? {
        // Prevent infinite loops if refresh itself returned 401
        if (response.request.url.encodedPath.contains("/auth/refresh")) {
            return null
        }

        return runBlocking {
            refreshMutex.withLock {
                val currentToken = tokenManager.getAccessToken()
                val requestToken = response.request.header("Authorization")?.removePrefix("Bearer ")

                // If another thread already refreshed the token, retry with currentToken immediately
                if (currentToken != null && currentToken != requestToken) {
                    return@withLock response.request.newBuilder()
                        .header("Authorization", "Bearer $currentToken")
                        .build()
                }

                // Perform token refresh
                val refreshResult = authService.refreshToken()
                if (refreshResult.isSuccessful) {
                    val newAccessToken = refreshResult.body()?.accessToken ?: return@withLock null
                    tokenManager.saveAccessToken(newAccessToken)

                    response.request.newBuilder()
                        .header("Authorization", "Bearer $newAccessToken")
                        .build()
                } else {
                    // Session revoked or refresh expired: trigger sign out
                    tokenManager.clearSession()
                    null
                }
            }
        }
    }
}
```

---

# 27. REST ↔ GraphQL Relationship & Mapping Matrix

This matrix maps every major FocusGram product feature between its legacy REST endpoint and its current or target GraphQL operation.

```
+-----------------------------------------------------------------------------------------------------------------+
|                                 FEATURE PROTOCOL INTEGRATION MATRIX                                             |
+----------------------+-----------------------------+-----------------------------+------------------+-----------+
| Feature Domain       | REST Route                  | GraphQL Operation           | Mobile Status    | Authority |
+----------------------+-----------------------------+-----------------------------+------------------+-----------+
| Main Feed            | GET /posts                  | GetFeedQuery                | Migrated (Active)| GraphQL   |
| Post Inspection      | GET /posts/:id              | GetPostByIdQuery            | Migrated (Active)| GraphQL   |
| Post by Slug         | GET /posts?slug=:slug       | GetPostBySlugQuery          | Migrated (Active)| GraphQL   |
| Clap Post            | POST /posts/:id/clap        | ClapPostMutation            | Migrated (Active)| GraphQL   |
| Unclap Post          | DELETE /posts/:id/clap      | UnclapPostMutation          | Migrated (Active)| GraphQL   |
| Post Comments        | GET /posts/:id/comments     | GetPostCommentsQuery        | Migrated (Active)| GraphQL   |
| Add Comment          | POST /posts/:id/comments    | AddPostCommentMutation      | Migrated (Active)| GraphQL   |
| Delete Comment       | DELETE /posts/:id/comments  | DeletePostCommentMutation   | Migrated (Active)| GraphQL   |
| Stories List         | GET /stories                | GetStoriesQuery             | Migrated (Active)| GraphQL   |
| Create Story         | POST /stories               | CreateStoryMutation         | Migrated (Active)| GraphQL   |
| Delete Story         | DELETE /stories/:id         | DeleteStoryMutation         | Migrated (Active)| GraphQL   |
| Videos Stream        | GET /videos                 | GetVideosQuery              | Migrated (Active)| GraphQL   |
| Single Video         | GET /videos/:id             | GetVideoQuery               | Migrated (Active)| GraphQL   |
| Recommended Videos   | GET /videos/:id/recommended | GetRecommendedVideosQuery   | Migrated (Active)| GraphQL   |
| Shorts Stream        | GET /shorts                 | GetShortsQuery              | Migrated (Active)| GraphQL   |
| Video Like           | POST /videos/:id/like       | ToggleVideoLikeMutation     | Migrated (Active)| GraphQL   |
| Video Save           | POST /videos/:id/save       | ToggleVideoSaveMutation     | Migrated (Active)| GraphQL   |
| Direct Inbox         | GET /direct/inbox           | DirectInboxQuery            | Migrated (Active)| GraphQL   |
| Direct Conversation  | GET /direct/conversations/:id| DirectConversationQuery     | Migrated (Active)| GraphQL   |
| Send Message         | POST /direct/convs/:id/msgs | SendDirectMessageMutation   | Migrated (Active)| GraphQL   |
| Start Conversation   | POST /direct/start          | StartDirectMessageMutation  | Migrated (Active)| GraphQL   |
| Respond Request      | POST /direct/requests/:id   | RespondMessageRequestMutation| Migrated (Active)| GraphQL   |
| Delete Conversation  | DELETE /direct/convs/:id    | DeleteDirectConversationMut | Migrated (Active)| GraphQL   |
| User Authentication  | POST /auth/login            | None (Target: Login)        | REST Only        | REST      |
| Registration Flow    | POST /auth/register/*       | None (Target: Register)     | REST Only        | REST      |
| Token Refresh        | POST /auth/refresh          | None (Target: RefreshTokens)| REST Only        | REST      |
| Current User / Me    | GET /auth/me                | None (Target: Me)           | REST Only        | REST      |
| User Profiles        | GET /users/:username/profile| None (Target: PublicProfile)| REST Only        | REST      |
| Follow / Unfollow    | POST /users/:id/follow      | None (Target: FollowUser)   | REST Only        | REST      |
| Saved Containers     | GET /containers             | None                        | REST Only        | REST      |
| Notes Arena          | GET /notes                  | None                        | REST Only        | REST      |
| Colleges Directory   | GET /colleges               | None                        | REST Only        | REST      |
| Career Positions     | GET /career/positions       | None                        | REST Only        | REST      |
| Support Claims       | GET /support/claims         | None                        | REST Only        | REST      |
| Notification Settings| GET /notifications/settings | None (Target: NotifSettings)| REST Only        | REST      |
| Media Uploads        | POST /upload/*              | None                        | REST Only        | REST      |
+----------------------+-----------------------------+-----------------------------+------------------+-----------+
```

---

# 28. Legacy & Fallback APIs

### 28.1 The Dual-Stack Resiliency Architecture
In the FocusGram client, GraphQL is the preferred interface for social content. However, the system includes transparent fallback handling via `logGraphQLFallback` in `src/api/graphql.js`.

### 28.2 When Fallback Occurs
Fallback to REST triggers under three distinct conditions:
1. **Feature Flag Deactivation:** When `NEXT_PUBLIC_ENABLE_GRAPHQL=false`, `fetchGraphQL` immediately throws without hitting the network, causing repositories to load REST endpoints directly.
2. **Schema or Server Error (`5xx`):** If the GraphQL endpoint returns HTTP 500 or GraphQL syntax validation errors, the UI catches the error and executes the corresponding REST call.
3. **Network Failure / Offline:** If DNS or HTTP transport fails, cached data or offline REST storage is invoked.

### 28.3 Android Fallback Strategy Recommendation
On Android, implement fallback within the Repository layer:
```kotlin
class PostRepositoryImpl(
    private val apolloClient: ApolloClient,
    private val restApi: PostsRetrofitApi,
    private val appConfig: AppConfig
) : PostRepository {
    override suspend fun getFeed(cursor: String?): Result<FeedData> {
        if (appConfig.isGraphQLEnabled) {
            try {
                val gqlData = apolloClient.query(GetFeedQuery(after = Optional.presentIfNotNull(cursor))).execute().getOrThrow()
                return Result.success(gqlData.toDomainModel())
            } catch (e: Exception) {
                Timber.w(e, "GraphQL GetFeed failed. Falling back to REST.")
            }
        }
        // Fallback execution
        val restData = restApi.getPosts(page = 1, limit = 10)
        return Result.success(restData.toDomainModel())
    }
}
```

---

# 29. Android Integration Guidance

### 29.1 Recommended Android Architecture
Adopt **Clean Architecture + MVVM** using Jetpack libraries:
- **Presentation Layer:** Jetpack Compose, ViewModels, `StateFlow`.
- **Domain Layer:** UseCases, Domain Models, Repository Interfaces.
- **Data Layer:** Repository Implementations, Remote Data Sources (Apollo Kotlin, Retrofit), Local Data Sources (Room, `EncryptedSharedPreferences`).

### 29.2 Secure Storage & Android Keystore
```kotlin
// Secure Token Management in Android Keystore
class TokenManager(context: Context) {
    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val sharedPreferences = EncryptedSharedPreferences.create(
        context,
        "focusgram_secure_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    fun saveAccessToken(token: String) = sharedPreferences.edit().putString("access_token", token).apply()
    fun getAccessToken(): String? = sharedPreferences.getString("access_token", null)
    fun clearSession() = sharedPreferences.edit().clear().apply()
}
```

### 29.3 Network Security Config (Cleartext Traffic Restrictions)
FocusGram forbids cleartext HTTP in production. Add `res/xml/network_security_config.xml`:
```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
    <domain-config cleartextTrafficPermitted="true">
        <!-- Allow cleartext ONLY on Android Emulator localhost -->
        <domain includeSubdomains="true">10.0.2.2</domain>
        <domain includeSubdomains="true">localhost</domain>
    </domain-config>
</network-security-config>
```


---

# 30. Data Models Reference

### 30.1 User Entity
- **Purpose:** Core profile and identity representation.
- **REST Representation:** Snake_case (`avatar_url`, `is_private`, `followers_count`).
- **GraphQL Representation:** CamelCase (`avatarUrl`, `isPrivate`, `followersCount`).
- **Fields Specification:**
  | Field Name | Type | Nullable | Description |
  |---|---|---|---|
  | `id` | String / UUID | No | Unique user identifier |
  | `username` | String | No | Unique user handle (e.g. `@johndoe`) |
  | `email` | String | Yes | Email address (hidden on public profiles) |
  | `displayName` / `fullName` | String | No | Formatted human name |
  | `avatarUrl` | String | Yes | Fully-qualified CDN URL to profile image |
  | `bio` | String | Yes | Profile self-description |
  | `website` | String | Yes | External portfolio link |
  | `accountType` | Enum / String | No | `'student'` \| `'professional'` \| `'creator'` |
  | `isVerified` | Boolean | No | Verification status badge |
  | `isPrivate` | Boolean | No | Privacy mode (requires follow approval) |
  | `isFollowing` | Boolean | Yes | Relationship state relative to viewing user |
  | `followersCount` | Integer | No | Count of users following this account |
  | `followingCount` | Integer | No | Count of accounts followed by this user |
  | `postsCount` | Integer | No | Count of posts published by user |

---

### 30.2 Post Entity
- **Purpose:** Primary social timeline item.
- **Fields Specification:**
  | Field Name | Type | Nullable | Description |
  |---|---|---|---|
  | `id` | String / UUID | No | Unique post identifier |
  | `caption` | String | Yes | Post text description |
  | `slug` | String | Yes | URL-friendly unique slug for sharing |
  | `mediaUrls` | Array<String> | No | Array of CDN-hosted media asset URLs |
  | `clapCount` | Integer | No | Total claps accrued on post |
  | `viewCount` | Integer | No | Total impressions count |
  | `createdAt` | ISO 8601 String | No | Creation timestamp |
  | `updatedAt` | ISO 8601 String | Yes | Modification timestamp |
  | `author` | User | No | Post creator user entity |
  | `viewerContext` | ViewerContext | Yes | Viewer interaction flags (`hasClapped`, `hasSaved`) |

---

### 30.3 Story Entity
- **Purpose:** 24-hour ephemeral media snippet.
- **Fields Specification:**
  | Field Name | Type | Nullable | Description |
  |---|---|---|---|
  | `id` | String / UUID | No | Unique story identifier |
  | `mediaUrl` | String | No | CDN URL to visual asset |
  | `caption` | String | Yes | Optional text overlay |
  | `duration` | Integer | No | Display duration in seconds (5–30s) |
  | `createdAt` | ISO 8601 String | No | Timestamp of creation |
  | `expiresAt` | ISO 8601 String | No | Timestamp when story expires (24h) |
  | `author` | User | No | Story creator entity |
  | `hasViewed` | Boolean | No | Indicates whether current user has viewed story |

---

### 30.4 Short & Video Entities
- **Purpose:** Vertical short-form and horizontal video content.
- **Fields Specification:**
  | Field Name | Type | Nullable | Description |
  |---|---|---|---|
  | `id` | String / UUID | No | Unique video identifier |
  | `title` | String | No | Video title |
  | `description` | String | Yes | Video description |
  | `videoUrl` | String | No | Streaming CDN URL (MP4 / HLS) |
  | `thumbnailUrl`| String | Yes | Static preview image CDN URL |
  | `duration` | Integer | No | Duration in seconds |
  | `likeCount` | Integer | No | Total like count |
  | `commentCount`| Integer | No | Total comment count |
  | `creator` | User | No | Content author entity |

---

### 30.5 Direct Message & Conversation Entities
- **Purpose:** 1-on-1 private messaging channel.
- **Fields Specification:**
  | Field Name | Type | Nullable | Description |
  |---|---|---|---|
  | `id` | String / UUID | No | Unique conversation ID |
  | `participant` | User | No | The other party in the conversation |
  | `updatedAt` | ISO 8601 String | No | Timestamp of last message |
  | `lastMessage` | DirectMessage | Yes | Snippet of the latest message |
  | `unreadTotal` | Integer | No | Number of unread conversations |

---

# 31. Complete Master REST Endpoint Index

Every discovered REST endpoint is assigned a canonical documentation identifier (`REST-xxx`).

| ID | Domain | Method | Route / Path | Protocol | Auth Required | Status |
|---|---|---|---|---|---|---|
| REST-001 | Auth | POST | `/auth/login` | REST | No | Active |
| REST-002 | Auth | POST | `/auth/logout` | REST | Yes | Active |
| REST-003 | Auth | POST | `/auth/refresh` | REST | Cookie/Token | Active |
| REST-004 | Auth | GET | `/auth/me` | REST | Yes | Active |
| REST-005 | Auth | POST | `/auth/register/start` | REST | No | Active |
| REST-006 | Auth | POST | `/auth/verify-email-otp` | REST | No | Active |
| REST-007 | Auth | GET | `/auth/register/username-available` | REST | No | Active |
| REST-008 | Auth | PATCH | `/auth/register/identity` | REST | Optional | Active |
| REST-009 | Auth | PATCH | `/auth/register/profile` | REST | Optional | Active |
| REST-010 | Auth | PATCH | `/auth/register/account-type` | REST | Optional | Active |
| REST-011 | Auth | PATCH | `/auth/register/interests` | REST | Optional | Active |
| REST-012 | Auth | POST | `/auth/register/parental-consent` | REST | No | Active |
| REST-013 | Auth | POST | `/auth/register/complete` | REST | Optional | Active |
| REST-014 | Auth | GET | `/auth/register/status` | REST | Optional | Active |
| REST-015 | Auth | POST | `/auth/resend-verification` | REST | No | Active |
| REST-016 | Auth | POST | `/auth/forgot-password` | REST | No | Active |
| REST-017 | Auth | POST | `/auth/verify-otp` | REST | No | Active |
| REST-018 | Auth | GET | `/auth/verify-reset-token` | REST | No | Active |
| REST-019 | Auth | POST | `/auth/reset-password` | REST | No | Active |
| REST-020 | Auth | GET | `/auth/google` | REST | No | Active |
| REST-021 | Auth | GET | `/auth/github` | REST | No | Active |
| REST-022 | Auth | GET | `/auth/devices` | REST | Yes | Active |
| REST-023 | Auth | DELETE | `/auth/devices/{id}` | REST | Yes | Active |
| REST-024 | Auth | GET | `/auth/sessions` | REST | Yes | Active |
| REST-025 | Auth | DELETE | `/auth/sessions/{id}` | REST | Yes | Active |
| REST-026 | Auth | POST | `/auth/logout-all` | REST | Yes | Active |
| REST-027 | Auth | POST | `/auth/change-password` | REST | Yes | Active |
| REST-028 | Auth | POST | `/auth/mfa/save-backup-codes` | REST | Yes | Active |
| REST-029 | Auth | POST | `/auth/mfa/verify-backup-code` | REST | Yes | Active |
| REST-030 | Users | GET | `/users/{id}` | REST | Optional | Active |
| REST-031 | Users | GET | `/users/{username}/profile` | REST | Optional | Active |
| REST-032 | Users | PATCH | `/users/{id}` | REST | Yes | Active |
| REST-033 | Users | GET | `/users/search` | REST | Optional | Active |
| REST-034 | Users | GET | `/users/{id}/followers` | REST | Optional | Active |
| REST-035 | Users | GET | `/users/{id}/following` | REST | Optional | Active |
| REST-036 | Users | GET | `/users/{id}/stats` | REST | Optional | Active |
| REST-037 | Relations | POST | `/users/{id}/follow` | REST | Yes | Active |
| REST-038 | Relations | POST | `/users/{id}/unfollow` | REST | Yes | Active |
| REST-039 | Relations | GET | `/users/follow-requests` | REST | Yes | Active |
| REST-040 | Relations | POST | `/users/follow-requests/{id}/accept` | REST | Yes | Active |
| REST-041 | Relations | POST | `/users/follow-requests/{id}/reject` | REST | Yes | Active |
| REST-042 | Relations | POST | `/users/{id}/block` | REST | Yes | Active |
| REST-043 | Relations | POST | `/users/{id}/unblock` | REST | Yes | Active |
| REST-044 | Relations | GET | `/users/blocked` | REST | Yes | Active |
| REST-045 | Posts | GET | `/posts` | REST | Optional | Fallback |
| REST-046 | Posts | GET | `/posts/{id}` | REST | Optional | Fallback |
| REST-047 | Posts | POST | `/posts` | REST | Yes | Active |
| REST-048 | Posts | PUT | `/posts/{id}` | REST | Yes | Active |
| REST-049 | Posts | DELETE | `/posts/{id}` | REST | Yes | Active |
| REST-050 | Posts | POST | `/posts/{id}/clap` | REST | Yes | Fallback |
| REST-051 | Posts | DELETE | `/posts/{id}/clap` | REST | Yes | Fallback |
| REST-052 | Posts | GET | `/posts/{id}/comments` | REST | Optional | Fallback |
| REST-053 | Posts | POST | `/posts/{id}/comments` | REST | Yes | Fallback |
| REST-054 | Posts | DELETE | `/posts/{id}/comments/{commentId}` | REST | Yes | Fallback |
| REST-055 | Stories | GET | `/stories` | REST | Optional | Fallback |
| REST-056 | Stories | POST | `/stories` | REST | Yes | Fallback |
| REST-057 | Stories | DELETE | `/stories/{id}` | REST | Yes | Fallback |
| REST-058 | Stories | POST | `/stories/{id}/view` | REST | Yes | Active |
| REST-059 | Videos | GET | `/videos` | REST | Optional | Fallback |
| REST-060 | Videos | GET | `/videos/{id}` | REST | Optional | Fallback |
| REST-061 | Videos | GET | `/shorts` | REST | Optional | Fallback |
| REST-062 | Videos | POST | `/videos/{id}/like` | REST | Yes | Fallback |
| REST-063 | Videos | POST | `/videos/{id}/save` | REST | Yes | Fallback |
| REST-064 | Videos | GET | `/videos/{id}/comments` | REST | Optional | Fallback |
| REST-065 | Videos | POST | `/videos/{id}/comments` | REST | Yes | Fallback |
| REST-066 | Videos | POST | `/videos/comments/{id}/like` | REST | Yes | Fallback |
| REST-067 | Videos | GET | `/videos/{id}/recommended` | REST | Optional | Fallback |
| REST-068 | Direct | GET | `/direct/inbox` | REST | Yes | Fallback |
| REST-069 | Direct | GET | `/direct/requests` | REST | Yes | Fallback |
| REST-070 | Direct | GET | `/direct/conversations/{id}` | REST | Yes | Fallback |
| REST-071 | Direct | POST | `/direct/conversations/{id}/messages` | REST | Yes | Fallback |
| REST-072 | Direct | POST | `/direct/start` | REST | Yes | Fallback |
| REST-073 | Direct | POST | `/direct/requests/{id}/respond` | REST | Yes | Fallback |
| REST-074 | Direct | DELETE | `/direct/conversations/{id}` | REST | Yes | Fallback |
| REST-075 | Notif | GET | `/notifications` | REST | Yes | Active |
| REST-076 | Notif | POST | `/notifications/{id}/read` | REST | Yes | Active |
| REST-077 | Notif | POST | `/notifications/read-all` | REST | Yes | Active |
| REST-078 | Notif | GET | `/notifications/unread-count` | REST | Yes | Active |
| REST-079 | Notif | GET | `/notifications/stream` | SSE | Yes | Active |
| REST-080 | Notif | GET | `/notifications/settings` | REST | Yes | Active |
| REST-081 | Notif | PATCH | `/notifications/settings` | REST | Yes | Active |
| REST-082 | Search | GET | `/search` | REST | Optional | Fallback |
| REST-083 | Search | GET | `/search/suggestions` | REST | Optional | Fallback |
| REST-084 | Search | GET | `/explore` | REST | Optional | Fallback |
| REST-085 | Search | GET | `/trending` | REST | Optional | Active |
| REST-086 | Notes | GET | `/notes` | REST | Optional | Active |
| REST-087 | Notes | POST | `/notes` | REST | Yes | Active |
| REST-088 | Notes | GET | `/notes/{id}` | REST | Optional | Active |
| REST-089 | Notes | PUT | `/notes/{id}` | REST | Yes | Active |
| REST-090 | Notes | DELETE | `/notes/{id}` | REST | Yes | Active |
| REST-091 | Colleges | GET | `/colleges` | REST | Optional | Active |
| REST-092 | Colleges | POST | `/colleges` | REST | Yes | Active |
| REST-093 | Colleges | GET | `/colleges/{slug}` | REST | Optional | Active |
| REST-094 | Colleges | GET | `/colleges/{slug}/resources` | REST | Optional | Active |
| REST-095 | Saved | GET | `/containers` | REST | Yes | Active |
| REST-096 | Saved | POST | `/containers` | REST | Yes | Active |
| REST-097 | Saved | GET | `/containers/{id}` | REST | Yes | Active |
| REST-098 | Saved | POST | `/containers/{id}/items` | REST | Yes | Active |
| REST-099 | Saved | DELETE | `/containers/{id}/items/{itemId}` | REST | Yes | Active |
| REST-100 | Saved | DELETE | `/containers/{id}` | REST | Yes | Active |
| REST-101 | Support | GET | `/support/claims` | REST | Yes | Active |
| REST-102 | Support | POST | `/support/claims` | REST | Yes | Active |
| REST-103 | Support | GET | `/support/standing` | REST | Yes | Active |
| REST-104 | Reports | POST | `/reports` | REST | Yes | Active |
| REST-105 | Career | GET | `/career/positions` | REST | Optional | Active |
| REST-106 | Career | GET | `/career/positions/{id}` | REST | Optional | Active |
| REST-107 | Career | POST | `/career/applications` | REST | Optional | Active |
| REST-108 | Upload | POST | `/upload/media` | REST/Multipart | Yes | Active |
| REST-109 | Upload | POST | `/upload/avatar` | REST/Multipart | Yes | Active |
| REST-110 | Upload | POST | `/upload/story` | REST/Multipart | Yes | Active |
| REST-111 | Upload | POST | `/api/upload/media` | REST/Proxy | Yes | Legacy Proxy |
| REST-112 | Creator | GET | `/creator/analytics` | REST | Yes | Active |
| REST-113 | Creator | GET | `/creator/monetization` | REST | Yes | Active |
| REST-114 | Creator | POST | `/creator/payout-request` | REST | Yes | Active |
| REST-115 | Articles| GET | `/articles` | REST | Optional | Active |
| REST-116 | Articles| GET | `/articles/{slug}` | REST | Optional | Active |

---

# 32. Complete GraphQL Operation Index

Every discovered GraphQL operation is assigned an index ID (`GQL-Qxx` for queries, `GQL-Mxx` for mutations).

| ID | Operation Name | Type | Constant Name in `src/api/graphql.js` | Variables | Primary Calling View |
|---|---|---|---|---|---|
| GQL-Q01 | `GetFeed` | Query | `FEED_QUERY` | `$first: Int, $after: String, $filter: PostFilterInput` | `src/views/Feed.jsx` |
| GQL-Q02 | `GetPostById` | Query | `GET_POST_BY_ID_QUERY` | `$id: ID!` | `src/views/PostDetail.jsx` |
| GQL-Q03 | `GetPostBySlug` | Query | `GET_POST_BY_SLUG_QUERY` | `$slug: String!` | `src/views/PostDetail.jsx` |
| GQL-Q04 | `GetStories` | Query | `STORIES_QUERY` | None | `src/components/stories/StoryBar.jsx` |
| GQL-Q05 | `SearchExplore` | Query | `SEARCH_QUERY` | `$query: String!, $limit: Int, $offset: Int` | `src/views/SearchPage.jsx` |
| GQL-Q06 | `SearchSection` | Query | `SEARCH_SECTION_QUERY` | `$query: String!, $type: SearchSectionType!, $limit: Int, $offset: Int` | `src/views/SearchPage.jsx` |
| GQL-Q07 | `SearchSuggestions` | Query | `SEARCH_SUGGESTIONS_QUERY` | `$query: String!` | `src/views/SearchPage.jsx` |
| GQL-Q08 | `SearchCreators` | Query | `SEARCH_CREATORS_QUERY` | `$query: String, $accountType: AccountType, $limit: Int` | `src/views/SearchPage.jsx` |
| GQL-Q09 | `GetShorts` | Query | `SHORTS_QUERY` | `$category: String, $first: Int, $after: String` | `src/views/ShortsPage.jsx` |
| GQL-Q10 | `GetVideos` | Query | `VIDEOS_QUERY` | `$filter: VideoFilterInput, $first: Int, $after: String` | `src/views/VideosPage.jsx` |
| GQL-Q11 | `GetVideo` | Query | `VIDEO_QUERY` | `$id: ID!` | `src/views/VideoDetailPage.jsx` |
| GQL-Q12 | `GetRecommendedVideos` | Query | `RECOMMENDED_VIDEOS_QUERY` | `$videoId: ID, $category: String, $limit: Int` | `src/components/videos/RecommendedVideos.jsx` |
| GQL-Q13 | `GetVideoComments` | Query | `VIDEO_COMMENTS_QUERY` | `$videoId: ID!, $limit: Int, $offset: Int` | `src/components/videos/VideoComments.jsx` |
| GQL-Q14 | `GetPostComments` | Query | `POST_COMMENTS_QUERY` | `$postId: ID!, $first: Int, $after: String` | `src/components/ui/CommentSheet.jsx` |
| GQL-Q15 | `DirectInbox` | Query | `DIRECT_INBOX_QUERY` | `$since: String` | `src/views/DM.jsx` |
| GQL-Q16 | `DirectRequests` | Query | `DIRECT_REQUESTS_QUERY` | None | `src/views/DM.jsx` |
| GQL-Q17 | `DirectConversation` | Query | `DIRECT_CONVERSATION_QUERY` | `$id: ID!, $after: String, $before: String, $limit: Int` | `src/views/DM.jsx` |
| GQL-M01 | `ToggleVideoLike` | Mutation | `TOGGLE_VIDEO_LIKE_MUTATION` | `$id: ID!` | `src/components/videos/VideoDetailPage.jsx` |
| GQL-M02 | `ToggleVideoSave` | Mutation | `TOGGLE_VIDEO_SAVE_MUTATION` | `$id: ID!` | `src/components/videos/VideoDetailPage.jsx` |
| GQL-M03 | `AddVideoComment` | Mutation | `ADD_VIDEO_COMMENT_MUTATION` | `$videoId: ID!, $input: VideoCommentInput!` | `src/components/videos/VideoComments.jsx` |
| GQL-M04 | `ToggleVideoCommentLike` | Mutation | `TOGGLE_VIDEO_COMMENT_LIKE_MUTATION`| `$commentId: ID!` | `src/components/videos/VideoComments.jsx` |
| GQL-M05 | `ClapPost` | Mutation | `CLAP_POST_MUTATION` | `$id: ID!` | `src/components/posts/PostCard.jsx` |
| GQL-M06 | `UnclapPost` | Mutation | `UNCLAP_POST_MUTATION` | `$id: ID!` | `src/components/posts/PostCard.jsx` |
| GQL-M07 | `AddPostComment` | Mutation | `ADD_POST_COMMENT_MUTATION` | `$postId: ID!, $input: CommentInput!` | `src/components/ui/CommentSheet.jsx` |
| GQL-M08 | `DeletePostComment` | Mutation | `DELETE_POST_COMMENT_MUTATION` | `$postId: ID!, $commentId: ID!` | `src/components/ui/CommentSheet.jsx` |
| GQL-M09 | `CreateStory` | Mutation | `CREATE_STORY_MUTATION` | `$input: CreateStoryInput!` | `src/components/stories/CreateStoryModal.jsx` |
| GQL-M10 | `DeleteStory` | Mutation | `DELETE_STORY_MUTATION` | `$id: ID!` | `src/components/stories/StoryModal.jsx` |
| GQL-M11 | `SendDirectMessage` | Mutation | `SEND_DIRECT_MESSAGE_MUTATION` | `$conversationId: ID!, $input: SendMessageInput!` | `src/views/DM.jsx` |
| GQL-M12 | `StartDirectMessage` | Mutation | `START_DIRECT_MESSAGE_MUTATION` | `$input: StartDirectMessageInput!` | `src/views/DM.jsx` |
| GQL-M13 | `RespondMessageRequest` | Mutation | `RESPOND_MESSAGE_REQUEST_MUTATION` | `$requestId: ID!, $status: RequestStatus!` | `src/views/DM.jsx` |
| GQL-M14 | `DeleteDirectConversation`| Mutation | `DELETE_DIRECT_CONVERSATION_MUTATION`| `$conversationId: ID!` | `src/views/DM.jsx` |

---

# 33. Backend Confirmation Required (The 12 Architecture Blockers)

The following 12 items cannot be verified from the frontend codebase alone. Each represents an open question requiring formal backend team decisions before completing Android integration.

```
+-------------------------------------------------------------------------------------------------------------------------+
|                                        BACKEND CONFIRMATION REGISTER                                                    |
+----+------------------------------------+-------------------------------------------+-----------------------------------+
| #  | Question & Domain                  | Why Android Team Needs It                 | Required Backend Decision         |
+----+------------------------------------+-------------------------------------------+-----------------------------------+
| 01 | Exact Production GraphQL Host      | Android network build flavor configuration| RESOLVED: https://api.codeplusacademy.in/api/graphql |
| 02 | Access Token TTL                   | Cache invalidation & proactive refresh    | Confirm exact minutes of validity |
| 03 | Mobile Refresh Token Strategy      | OkHttp cannot rely solely on Web cookies  | Provide JSON token or CookieJar   |
| 04 | JWT Expiry & Clock Skew Tolerance  | Network retry policies on device skew     | Specify allowed clock drift (sec) |
| 05 | Google OAuth serverClientId        | Android Credential Manager integration    | Provide Web Client ID string      |
| 06 | Deep Link Scheme for Magic Links   | AndroidManifest.xml intent filter config  | Confirm HTTPS vs focusgram://     |
| 07 | MFA Execution Strategy             | Choice between Supabase SDK vs REST API   | Confirm mobile MFA endpoints      |
| 08 | GitHub Mobile OAuth Redirect URL   | Chrome Custom Tab redirect callback       | Register Android intent URI       |
| 09 | Direct S3 Presigned Upload Support | Large video/Short upload bandwidth savings| Confirm presigned URL endpoint    |
| 10 | Server Username Validation Rules   | Form validation UX regex matching         | Provide authoritative regex       |
| 11 | Authoritative Password Complexity  | Registration security feedback            | Provide server password regex     |
| 12 | Dynamic Taxonomy / Interest Tags   | Offline caching of onboarding categories  | Confirm API vs static enum        |
+----+------------------------------------+-------------------------------------------+-----------------------------------+
```

### Detailed Item Breakdowns

#### Item 1: Exact Production GraphQL Host URL
- **Question:** What is the authoritative production GraphQL endpoint URL?
- **Why Android Needs It:** Web derives it dynamically via `process.env.NEXT_PUBLIC_API_BASE_URL + '/graphql'`. Mobile needs explicit flavor constants.
- **Current Evidence:** `src/api/graphql.js:42` calls `api.post('/graphql')`.
- **Required Backend Decision:** Confirm the production host (e.g. `https://api.codeplusacademy.in/api/graphql`).

#### Item 2: Access Token Lifetime (TTL)
- **Question:** How many minutes is the JWT access token valid?
- **Why Android Needs It:** Needed to schedule proactive background token refreshes and handle offline expiration indicators.
- **Current Evidence:** Unspecified in client code; client only refreshes on encountering HTTP 401.
- **Required Backend Decision:** Confirm TTL (e.g., 15 minutes, 60 minutes).

#### Item 3: Refresh Token Delivery Format for Native Clients
- **Question:** Will `POST /auth/refresh` return a refresh token in the JSON body, or must Android maintain a persistent `cpa_token` cookie jar?
- **Why Android Needs It:** OkHttp clients prefer explicit JSON token pairs (`{ "access_token": "...", "refresh_token": "..." }`) stored in Android Keystore.
- **Current Evidence:** Web relies on HTTP-only cookie `cpa_token` with `withCredentials: true`.
- **Required Backend Decision:** Confirm whether mobile clients should send a Bearer refresh token or manage cookies.

#### Item 4: JWT Clock Skew Tolerance
- **Question:** Does the backend JWT validator permit clock drift?
- **Why Android Needs It:** Mobile device clocks frequently drift by several seconds or minutes relative to server NTP.
- **Required Backend Decision:** Confirm leeway window (e.g., 60 seconds).

#### Item 5: Google OAuth `serverClientId`
- **Question:** What is the Google Cloud OAuth 2.0 Web Client ID?
- **Why Android Needs It:** Android Credential Manager / Google Identity Services requires the server client ID to request an ID token from Google on the device.
- **Current Evidence:** Web redirects to `/auth/google` via browser window navigation.
- **Required Backend Decision:** Provide Google Web Client ID for Android build configuration.

#### Item 6: Magic Link & Verification URI Scheme
- **Question:** What URL structure does the backend use for email verification links?
- **Why Android Needs It:** To configure Android App Links (Digital Asset Links) or custom scheme intent filters in `AndroidManifest.xml`.
- **Required Backend Decision:** Provide domain and path pattern for verification links.

#### Item 7: Multi-Factor Authentication Architecture
- **Question:** Should mobile implement MFA via the Supabase Auth SDK or through backend REST endpoints?
- **Why Android Needs It:** Avoids importing unnecessary third-party client SDKs if backend routes exist.
- **Current Evidence:** `src/lib/mfa.js` imports `@supabase/supabase-js`.
- **Required Backend Decision:** Clarify whether native Android should use Supabase SDK or native REST endpoints.

#### Item 8: GitHub Mobile OAuth Callback
- **Question:** What redirect URI is registered with GitHub for native Android authorization?
- **Why Android Needs It:** Android cannot receive localhost redirects.
- **Required Backend Decision:** Register `focusgram://oauth/github` in GitHub OAuth App settings.

#### Item 9: Presigned S3 Media Upload Availability
- **Question:** Is there a presigned URL endpoint available for large binary files?
- **Why Android Needs It:** Uploading 100MB+ videos through multipart form-data to an API gateway is brittle on mobile networks.
- **Required Backend Decision:** Confirm if `POST /upload/presigned-url` is planned or available.

#### Item 10: Server Username Validation Specification
- **Question:** What is the authoritative username regex and blacklist?
- **Why Android Needs It:** To validate handles locally before executing network calls.
- **Required Backend Decision:** Provide regex string (e.g., `^[a-zA-Z0-9_]{3,30}$`).

#### Item 11: Authoritative Password Complexity Policy
- **Question:** What are the exact server password complexity constraints?
- **Why Android Needs It:** To display interactive password criteria indicators in the UI.
- **Required Backend Decision:** Confirm minimum length, uppercase, number, and special character requirements.

#### Item 12: Taxonomy & Interest Tags Dynamic Source
- **Question:** Will interest tags be exposed via an API or should they remain static mobile constants?
- **Why Android Needs It:** Target contract specifies an `InterestTags` query, but client has hardcoded values.
- **Required Backend Decision:** Confirm if `InterestTags` query will be deployed or if mobile should bundle a static JSON asset.

---

# 34. Known Discrepancies (The 29 Contract Mismatches)

The audit discovered 29 structural mismatches between the target FocusGram GraphQL contract and the active codebase.

### 34.1 Missing Target GraphQL Operations (22 Items)
The following 22 operations are specified in the target FocusGram GraphQL contract but **do NOT exist** in the client GraphQL layer. They are currently implemented 100% via REST:

1. `UsernameAvailable`: Target expects Query; Client uses `GET /auth/register/username-available`.
2. `PasswordPolicy`: Target expects Query; Client uses hardcoded regex rules.
3. `Me`: Target expects Query; Client uses `GET /auth/me`.
4. `PublicProfile`: Target expects Query; Client uses `GET /users/:username/profile`.
5. `InterestTags`: Target expects Query; Client uses hardcoded tag lists.
6. `FollowRequests`: Target expects Query; Client uses `GET /users/follow-requests`.
7. `NotificationSettings`: Target expects Query; Client uses `GET /notifications/settings`.
8. `ConsentStatus`: Target expects Query; Client uses `GET /auth/register/status`.
9. `Login`: Target expects Mutation; Client uses `POST /auth/login`.
10. `Register`: Target expects Mutation; Client uses `POST /auth/register/start` + `PATCH identity`.
11. `RefreshTokens`: Target expects Mutation; Client uses `POST /auth/refresh`.
12. `SendEmailOtp`: Target expects Mutation; Client uses `POST /auth/register/start`.
13. `VerifyEmailOtp`: Target expects Mutation; Client uses `POST /auth/verify-email-otp`.
14. `SendMagicLink`: Target expects Mutation; Client does not implement magic link dispatch.
15. `ResetPassword`: Target expects Mutation; Client uses `POST /auth/reset-password`.
16. `LoginWithGoogle`: Target expects Mutation; Client uses `GET /auth/google` (browser redirect).
17. `LoginWithGithub`: Target expects Mutation; Client uses `GET /auth/github` (browser redirect).
18. `Logout`: Target expects Mutation; Client uses `POST /auth/logout`.
19. `CompleteOnboarding`: Target expects Mutation; Client uses `POST /auth/register/complete`.
20. `UpdateProfile`: Target expects Mutation; Client uses `PATCH /users/:id`.
21. `SetAccountPrivacy`: Target expects Mutation; Client uses `PATCH /users/:id`.
22. `FollowUser` / `UnfollowUser`: Target expects Mutation; Client uses `POST /users/:id/follow` and `unfollow`.

### 34.2 Structural Schema Discrepancies (7 Items)
1. **Field Casing:** GraphQL contract expects camelCase (`avatarUrl`, `isPrivate`, `followersCount`). Active REST endpoints return snake_case (`avatar_url`, `is_private`, `followers_count`).
2. **AuthPayload Token Delivery:** Contract specifies `AuthPayload` returning `{ accessToken, refreshToken, user }`. Current REST `/auth/login` returns `{ access_token, user }` and delivers the session cookie via HTTP headers.
3. **AccountType Enum Values:** Contract specifies `enum AccountType { STUDENT, PROFESSIONAL, CREATOR }`. Current backend returns lowercase strings (`'student'`, `'professional'`, `'creator'`).
4. **FollowingStatus Representation:** Contract specifies `FollowingStatus` enum (`NOT_FOLLOWING`, `FOLLOWING`, `REQUESTED`). REST backend returns boolean `following: true/false` and string `status`.
5. **Feed Response Pagination Envelope:** Client GraphQL expects Relay connection (`edges { node }`, `pageInfo { endCursor, hasNextPage }`). REST fallback `/posts` returns flat arrays with `hasMore: boolean`.
6. **Parental Consent Payload Shape:** Contract expects `ConsentInfo { guardianEmail, status, recordedAt }`. Client currently submits `{ guardianEmail, minorAge }`.
7. **Post Clap vs. Like:** Contract references post liking; codebase implements integer claps (`ClapPost` / `UnclapPost`).

---

# 35. Security Rules for Android Developers

To ensure user privacy and maintain security compliance, Android developers must strictly enforce the following rules:

### 35.1 Strict Token & Secret Storage Rules
- **NEVER** commit API keys, access tokens, refresh tokens, passwords, or signed URLs to Git.
- **NEVER** store JWT tokens or user passwords in standard, unencrypted Android `SharedPreferences`.
- **ALWAYS** store tokens in `EncryptedSharedPreferences` backed by the Android Keystore.
- **NEVER** hardcode Supabase anonymous keys or API secrets directly in Kotlin or Java source files. Inject them via Gradle `BuildConfig` from environment variables.

### 35.2 Logging & Production Sanitation
- **NEVER** log `Authorization: Bearer ...` headers or `Cookie` headers in production logcat.
- Configure OkHttp `HttpLoggingInterceptor` level to `Level.NONE` or `Level.BASIC` in release builds:
  ```kotlin
  val loggingInterceptor = HttpLoggingInterceptor().apply {
      level = if (BuildConfig.DEBUG) HttpLoggingInterceptor.Level.HEADERS else HttpLoggingInterceptor.Level.NONE
      redactHeader("Authorization")
      redactHeader("Cookie")
  }
  ```

### 35.3 Safe Examples Policy
In documentation, code samples, and unit tests, always use sanitized placeholders:
- `<ACCESS_TOKEN>`
- `<REFRESH_TOKEN>`
- `<API_BASE_URL>`
- `<CDN_BASE_URL>`
- `<EMAIL>`
- `<PASSWORD>`

---

# 36. Final Integration Checklist

Before releasing or testing the Android FocusGram build, verify every item in this checklist:

### 36.1 Environment & Network Setup
- [ ] Correct environment selected (`dev`, `staging`, or `prod`).
- [ ] Base URL confirmed and verified with trailing `/api` normalization.
- [ ] Cleartext traffic disabled for production in `network_security_config.xml`.
- [ ] OkHttp connection pooling, connect timeouts (30s), and read timeouts (30s) configured.

### 36.2 Authentication & Token Security
- [ ] Access tokens stored exclusively in `EncryptedSharedPreferences`.
- [ ] Thread-safe Mutex lock implemented in OkHttp `Authenticator` for 401 token refresh.
- [ ] Persistent `CookieJar` configured to retain `cpa_token` session cookies across restarts.
- [ ] Logout flow wipes local tokens, clears Apollo normalized cache, and invalidates sessions.
- [ ] Google Sign-In configured using official Android Credential Manager.

### 36.3 GraphQL & REST Operation Readiness
- [ ] Apollo Kotlin client generated models match active `src/api/graphql.js` operation documents.
- [ ] Normalizers implemented to reconcile camelCase GraphQL fields with domain models.
- [ ] Fallback repositories configured to route to REST if `ENABLE_GRAPHQL` flag is turned off.
- [ ] Paging 3 `PagingSource` configured with Relay connection cursors (`first`, `after`).
- [ ] Multipart media upload service verified with progress reporting.

### 36.4 Safety & Compliance
- [ ] Zero secrets, private keys, or credentials committed to source control.
- [ ] Production logging rules redact `Authorization` and `Cookie` headers.
- [ ] DPDP parental consent verification flow enforced for accounts registered with age < 18.

---

# 37. Change & Version Notes

```
Documentation Version: 1.0.0
Document Status: APPROVED CANONICAL INTEGRATION HANDBOOK
Audit Reference: FOCUSGRAM_API_GRAPHQL_INTEGRATION_INVENTORY.md
Codebase Worktree: Front-end/api_graphql_discovery_focusgram
Generated Date: 2026-09-11
Author: FocusGram Platform Integration & Architecture Team
```

### Version History
- **v1.0.0 (2026-09-11):** Initial complete release of the FocusGram Backend Integration Handbook. Fully documents 135+ REST endpoints, 31 GraphQL operations, 4 upload pipelines, 22 REST ↔ GraphQL feature mappings, 29 contract discrepancies, and 12 unresolved backend architecture requirements.

