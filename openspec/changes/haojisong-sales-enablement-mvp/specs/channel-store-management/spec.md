## ADDED Requirements

### Requirement: Channel type management
The system SHALL classify channels as 核心合伙人, 城市合伙人, or 城市服务商.

#### Scenario: User creates channel
- **WHEN** an authorized user creates a channel record
- **THEN** the system requires one of 核心合伙人, 城市合伙人, or 城市服务商 as the channel type

### Requirement: Channel records
The system SHALL manage channel name, type, region, contact, assigned BD, status, signed date, expected store count, and remarks.

#### Scenario: Region manager views channel detail
- **WHEN** a region manager opens a channel detail page
- **THEN** the system shows channel profile, related stores, feedback, material usage, and assigned BD according to data scope

### Requirement: Channel signing progress fields
The system SHALL support channel signing progress fields including registration date, sales owner or responsible BD, region, province, city, channel name, channel contact, sample store, start status, signing amount, total target, monthly target, total completion, monthly completion, target gap, monthly gap, authorization牌 requirement, referrer, data source, external ID, and last sync time.

#### Scenario: External channel progress is synced
- **WHEN** channel signing progress data is imported or synced from an external source
- **THEN** the system maps supported fields to the channel progress record and stores source, external ID, raw snapshot, and last sync time

### Requirement: Store records
The system SHALL manage store name, type, channel, assigned BD, city, address, status, signed date, payment date, online date, first order date, photos, screenshots, and remarks.

#### Scenario: BD creates store
- **WHEN** a BD creates a store under an assigned channel
- **THEN** the store is linked to that channel and BD and appears in permitted store lists

### Requirement: Store setup progress fields
The system SHALL support store setup progress fields including registration date, province, city, agent, channel information, store name, store status, setup document collection completion time, full document collection completion time, responsible sales, referrer, remarks, payment status, data source, external ID, and last sync time.

#### Scenario: Store progress data is synced
- **WHEN** external store progress data contains setup document or full document collection dates
- **THEN** the system stores those dates and exposes them in store detail and setup progress views

### Requirement: Store status tracking
The system SHALL track store status at least for 已拜访, 有意向, 待签约, 已签约, 收集建店资料, 收集商品资料, 资料全部收集, 资质重复, 已回款, 已上线, 已开业, 已出单, 搁置.

#### Scenario: BD updates store status
- **WHEN** a BD changes a store status
- **THEN** the system records the new status, operator, time, remark, and optional image attachments

### Requirement: Opening progress checklist
The system SHALL support a lightweight opening progress checklist based on existing opening materials, including contract, setup documents, storefront photo, platform setup, product setup, training, and opening.

#### Scenario: Store enters setup stage
- **WHEN** a store is marked as signed
- **THEN** authorized users can track opening checklist items for that store

### Requirement: Channel lead creation option
The system SHALL allow channel-side store lead creation only when the feature is enabled by configuration.

#### Scenario: Channel lead creation disabled
- **WHEN** a channel user opens the store page while lead creation is disabled
- **THEN** the system hides store lead creation actions

### Requirement: Intended channel tracking
The system SHALL support intended channel records with date, responsible sales, region, province, city, channel name, contact, intent level, follow-up status, data source, external ID, and last sync time.

#### Scenario: BD reviews high-intent channels
- **WHEN** a BD opens intended channel list and filters by high intent
- **THEN** the system shows high-intent channel records assigned to that BD according to data scope

### Requirement: External data conflict handling
The system MUST preserve manually confirmed channel and store data when external synchronized data conflicts with local edits unless an authorized user chooses to overwrite.

#### Scenario: External sync conflicts with manual edit
- **WHEN** an external sync returns a different value for a field manually edited in the system
- **THEN** the system records a conflict and keeps the local value until an authorized user resolves it

### Requirement: Excel import and API sync
The system SHALL support both Excel import and external API synchronization for channel, store, intended channel, and target progress data.

#### Scenario: User imports signing progress Excel
- **WHEN** an authorized user imports a signing progress Excel file
- **THEN** the system validates mapped fields, stores raw row snapshots, creates or updates matched records, and reports successes, failures, and conflicts

#### Scenario: External API sync runs
- **WHEN** a configured external API sync job runs
- **THEN** the system uses the same field mapping and conflict rules as Excel import
