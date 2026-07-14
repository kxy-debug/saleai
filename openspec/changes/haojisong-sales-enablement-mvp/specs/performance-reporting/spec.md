## ADDED Requirements

### Requirement: Target setting
The system SHALL allow the sales owner to set monthly and weekly targets for BD users and regions.

#### Scenario: Sales owner sets weekly target
- **WHEN** the sales owner saves a weekly target for a BD
- **THEN** the target is visible in the BD workbench and performance pages

### Requirement: Channel target progress
The system SHALL support channel-level total target, monthly target, total completion, monthly completion, total gap, monthly gap, and related responsible sales fields.

#### Scenario: Manager views channel target progress
- **WHEN** a sales owner opens channel target progress
- **THEN** the system shows each channel's target, completion, gap, responsible sales, region, and province/city according to data scope

### Requirement: Manual performance submission
The system SHALL allow BD users to manually submit and update their own performance data for configured periods.

#### Scenario: BD submits weekly performance
- **WHEN** a BD submits signed store count, online store count, visit count,回款 count, and remarks for a week
- **THEN** the submitted data becomes effective immediately

### Requirement: External performance source reservation
The system SHALL reserve data source, external ID, raw snapshot, and last sync time fields for performance-related target and progress records.

#### Scenario: External target progress API is connected
- **WHEN** an external API provides channel or BD target progress data
- **THEN** the system stores the source metadata and can display whether the value came from manual entry or external synchronization

### Requirement: Performance operation logs
The system MUST record operation logs for every performance create, update, withdraw, approve, reject, or correction action.

#### Scenario: BD updates submitted performance
- **WHEN** a BD modifies previously submitted performance data
- **THEN** the system records operator, operation time, operation type, period, target user, previous data, new data, remark, and optional IP or device information

### Requirement: Performance summaries
The system SHALL calculate monthly and weekly completion summaries, rankings, and differences from manually submitted performance data and configured targets.

#### Scenario: Region manager views ranking
- **WHEN** a region manager opens BD ranking
- **THEN** the system shows permitted BD users with target, completed value, completion rate, and ranking

### Requirement: Store-derived performance is deferred
The system MUST NOT require store status changes to automatically determine P0 performance results.

#### Scenario: Store status changes
- **WHEN** a store is updated to 已上线
- **THEN** the system keeps performance results based on submitted performance data unless a future automatic aggregation feature is enabled
