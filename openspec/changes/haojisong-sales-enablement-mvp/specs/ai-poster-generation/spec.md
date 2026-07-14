## ADDED Requirements

### Requirement: AI content generation
The system SHALL generate sales copy, poster copy, private chat scripts, group messages, case copy, and short video scripts from approved prompt templates, structured business inputs, and a real large model provider.

#### Scenario: Market operator generates outreach copy
- **WHEN** a market operator selects a scenario, target audience, prompt template, and required variables
- **THEN** the system creates an AI generation task and stores structured output for review or publishing

### Requirement: Template fallback generation
The system SHALL support template-based fallback generation when the large model provider is unavailable, disabled, or returns an error.

#### Scenario: Large model generation fails
- **WHEN** a large model generation task fails
- **THEN** the system creates an editable draft from the configured fallback template and records the model failure reason

### Requirement: AI review workflow
The system MUST support one-step review for AI generated content and a configurable auto-review switch.

#### Scenario: Auto-review disabled
- **WHEN** AI content is generated while auto-review is disabled
- **THEN** the generated content enters pending review and cannot be published until approved

#### Scenario: Auto-review enabled
- **WHEN** AI content is generated while auto-review is enabled
- **THEN** the generated content is automatically marked approved and can be published

### Requirement: Risk language control
The system MUST check AI generated content against configured forbidden or risky expressions before approval or auto-approval.

#### Scenario: Risky expression is found
- **WHEN** generated content contains configured risky expressions
- **THEN** the system flags the content and prevents automatic publishing

### Requirement: Poster template management
The system SHALL manage fixed poster templates with template type, preview image, size, variable schema, status, and visibility.

#### Scenario: Admin adds 100-order case template
- **WHEN** an administrator creates a published template for a 100-order case poster
- **THEN** users can select the template when generating matching case posters

### Requirement: Poster generation
The system SHALL generate posters by filling fixed templates with structured variables such as store name, case level, SKU count, daily orders, opening period, profit range, BD name, phone, and QR code.

#### Scenario: BD generates personalized poster
- **WHEN** a BD selects a poster template and fills required variables
- **THEN** the system generates a poster image, stores it, and records the generation event

### Requirement: Initial poster fidelity
The system SHALL implement initial poster templates with high visual fidelity to existing sample posters where practical while preserving readability, variable field safety, QR code placement, and mobile download usability.

#### Scenario: Long store name is used
- **WHEN** a poster is generated with a long store name
- **THEN** the system wraps, truncates, or scales the text so it does not overlap other poster content

### Requirement: Initial poster types
The system SHALL support initial poster template types for 招商宣传, 渠道签约案例, 门店100单案例, S/A级门店数据模板, and 0风险开店宣传.

#### Scenario: User filters poster templates
- **WHEN** a user filters templates by 门店100单案例
- **THEN** the system returns published templates of that type
