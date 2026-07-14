## ADDED Requirements

### Requirement: Material center management
The system SHALL allow authorized backend users to create, upload, classify, tag, publish, unpublish, and delete sales materials.

#### Scenario: Market operator publishes material
- **WHEN** a market operator publishes a draft material
- **THEN** BD and channel users with matching visibility can view and use the material

### Requirement: Material usage
The system SHALL allow BD and channel users to copy text, preview files, download images, play videos, and favorite materials.

#### Scenario: User copies sales copy
- **WHEN** a BD copies a material's text content
- **THEN** the system records a copy usage event for that material and user

### Requirement: Document download library
The system SHALL provide a document download library with file type, category, visibility, version, publish status, preview, and download.

#### Scenario: Channel downloads merchant contract template
- **WHEN** a channel user opens the contract category
- **THEN** the system shows the merchant contract template if it is published and visible to that role

### Requirement: Sensitive contract boundary
The system MUST NOT expose core partner contracts, city partner contracts, city service provider contracts, internal pricing policies, or channel底价资料 to front-end channel download pages in P0.

#### Scenario: Channel user searches internal policy
- **WHEN** a channel user searches document downloads
- **THEN** the system excludes internal channel contracts and pricing policies from the result

### Requirement: Training resource library
The system SHALL manage training resources as a searchable resource library in P0.

#### Scenario: BD searches opening process
- **WHEN** a BD searches training resources for opening process
- **THEN** the system returns matching PDF, PPT, Word, Excel, image, or video resources with preview or download actions according to permission

### Requirement: File storage abstraction
The system SHALL store material, document, training, image, video, poster, and import files through a storage abstraction that supports OSS/COS-compatible object storage and local development storage.

#### Scenario: File is uploaded in development
- **WHEN** a user uploads a file in a local development environment
- **THEN** the system stores the file with the local storage driver and records metadata using the same API contract as object storage

### Requirement: Video resource management
The system SHALL support uploading, categorizing, publishing, playing, and downloading existing video resources.

#### Scenario: Channel watches merchant education video
- **WHEN** a channel user opens a published video resource
- **THEN** the system plays the video and records a view event
