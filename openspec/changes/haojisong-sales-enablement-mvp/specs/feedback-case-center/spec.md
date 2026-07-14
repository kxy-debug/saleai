## ADDED Requirements

### Requirement: Feedback submission
The system SHALL allow channel users to submit feedback with type, title, description, related store, images, and contact information.

#### Scenario: Channel submits opening issue
- **WHEN** a channel user submits a feedback item related to a store
- **THEN** the system assigns it to the responsible BD when available

### Requirement: Feedback handling
The system SHALL support feedback statuses 待处理, 处理中, 已解决, and 已关闭.

#### Scenario: BD resolves feedback
- **WHEN** a BD enters a solution and marks feedback as resolved
- **THEN** the system updates the status and records handling time and operator

### Requirement: BD rating
The system SHALL allow channel users to rate BD service after feedback closure or configured service milestones.

#### Scenario: Feedback is closed
- **WHEN** a feedback item is closed
- **THEN** the channel user can submit a rating and optional comment for the responsible BD

### Requirement: FAQ conversion
The system SHALL allow authorized users to convert resolved feedback into FAQ content.

#### Scenario: Market operator converts feedback
- **WHEN** a market operator converts resolved feedback to FAQ
- **THEN** the FAQ is created with source feedback reference and can be edited before publishing

### Requirement: Case record management
The system SHALL support basic case records for channel cases, store cases, BD reports, and region reports.

#### Scenario: Market operator creates store case
- **WHEN** a market operator creates a store case with store, channel, BD, images, metrics, and story copy
- **THEN** the case is saved and can be used as material or poster generation input
