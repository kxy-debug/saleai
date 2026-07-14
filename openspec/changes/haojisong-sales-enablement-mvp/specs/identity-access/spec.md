## ADDED Requirements

### Requirement: Role-based access
The system SHALL support role-based access for headquarters admin, market operator, sales owner, region manager, BD, core partner, city partner, and city service provider.

#### Scenario: User sees permitted menus
- **WHEN** a user logs in with a role
- **THEN** the system displays only menus and actions permitted for that role

### Requirement: Data scope enforcement
The system MUST enforce data scope for headquarters, region, BD, and channel users.

#### Scenario: BD views own data
- **WHEN** a BD opens channel, store, feedback, or performance pages
- **THEN** the system returns only data assigned to that BD unless the user has broader permissions

### Requirement: Region and organization management
The system SHALL allow authorized users to manage regions, users, supervisors, and user status.

#### Scenario: Sales owner assigns region manager
- **WHEN** the sales owner assigns a manager to a region
- **THEN** the manager can view the region's channels, stores, feedback, and performance summaries

### Requirement: Operation logs for sensitive actions
The system MUST record operation logs for permission changes, publish actions, file changes, AI review actions, and performance submissions.

#### Scenario: Permission is changed
- **WHEN** an administrator changes a role permission
- **THEN** the system records operator, time, target role, previous value, new value, and remark

### Requirement: Branded login experience
The system SHALL provide a branded login page with the logo, system name, daily motivational quote, red growth visual, case poster carousel, and a clean login card.

#### Scenario: User opens login page
- **WHEN** a user opens the login page
- **THEN** the system displays the login form together with brand visuals, case poster carousel, and the current day's motivational quote

#### Scenario: Daily quote changes
- **WHEN** the calendar date changes
- **THEN** the login page displays the motivational quote configured for that date or falls back to a default quote
