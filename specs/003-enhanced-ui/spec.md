# Feature Specification: Enhanced UI Features

**Feature Branch**: `003-enhanced-ui`
**Created**: 2026-01-05
**Status**: Draft
**Input**: User description: "003-enhanced-ui"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Permission Control for File Modifications (Priority: P1)

As a developer using Open Chat, I need to control how and when the extension modifies my files so that I can maintain confidence in the changes being made to my codebase and prevent unwanted modifications.

**Why this priority**: This is critical for user trust and adoption. Without clear permission controls, users may be hesitant to use the extension for real work due to fear of unintended changes. This directly addresses the primary concern of any code-modifying tool.

**Independent Test**: Can be fully tested by toggling between different permission modes (Ask Before Edits, Auto-Accept, Plan Mode) and verifying that the extension respects the selected mode when proposing file modifications. Delivers immediate value by giving users control over their workflow.

**Acceptance Scenarios**:

1. **Given** I have enabled "Ask Before Edits" mode, **When** the assistant proposes a file modification, **Then** I see a permission prompt before any changes are applied
2. **Given** I have enabled "Auto-Accept" mode, **When** the assistant proposes a file modification, **Then** the changes are applied automatically without prompting
3. **Given** I have enabled "Plan Mode", **When** I submit a request, **Then** the assistant creates a plan document instead of making immediate changes
4. **Given** I have configured "Always Allow" patterns for specific tool commands, **When** the assistant uses those tools, **Then** no permission prompt is shown
5. **Given** I toggle between permission modes, **When** I switch modes, **Then** a visual indicator shows the current active mode
6. **Given** I enable "YOLO mode", **When** the assistant proposes any changes, **Then** all changes are auto-accepted without any prompts

---

### User Story 2 - Review File Changes Before Accepting (Priority: P1)

As a developer reviewing assistant-proposed changes, I need to see complete diffs with syntax highlighting inline in the chat so that I can quickly understand what will be changed without switching contexts or opening external tools.

**Why this priority**: Reviewing changes is a critical part of the workflow. Without inline diff viewing, users must context-switch to their editor or other tools, significantly slowing down the development cycle. This feature enables informed decision-making.

**Independent Test**: Can be fully tested by having the assistant propose file modifications and verifying that complete, syntax-highlighted diffs appear inline in the chat. Delivers immediate value by streamlining the review process.

**Acceptance Scenarios**:

1. **Given** the assistant proposes changes to a file, **When** I view the message, **Then** I see a complete diff with additions, deletions, and unchanged context
2. **Given** I'm viewing a diff in the chat, **When** I look at code blocks, **Then** syntax highlighting is applied based on the file's language
3. **Given** I'm viewing a diff for a large file change, **When** the diff exceeds a reasonable length, **Then** the diff is intelligently truncated with an option to expand
4. **Given** I see a diff in the chat, **When** I click the "Open in VS Code Diff Editor" button, **Then** the diff opens in VS Code's native diff viewer
5. **Given** I'm viewing multiple file changes, **When** I scroll through the message, **Then** each file's diff is clearly separated and labeled

---

### User Story 3 - Interactive Command Discovery (Priority: P2)

As a user exploring Open Chat capabilities, I need an interactive command palette that shows all available commands when I type "/" so that I can discover and use commands without memorizing syntax or consulting documentation.

**Why this priority**: Discoverability is essential for feature adoption. Without a command palette, users must rely on documentation or memory, creating friction. This feature makes the extension more accessible and reduces the learning curve.

**Independent Test**: Can be fully tested by typing "/" in the input field and verifying that an interactive modal appears showing all available commands with descriptions. Delivers immediate value by making commands self-documenting.

**Acceptance Scenarios**:

1. **Given** I'm typing in the chat input, **When** I type "/", **Then** a command palette modal appears showing all available commands
2. **Given** the command palette is open, **When** I type additional characters, **Then** the list filters to show matching commands
3. **Given** I see a command in the palette, **When** I hover or select it, **Then** I see the command's description and usage syntax
4. **Given** I select a command from the palette, **When** I press Enter or click it, **Then** the command is inserted into the chat input
5. **Given** I have custom commands configured, **When** I open the command palette, **Then** custom commands appear alongside built-in commands
6. **Given** the command palette is open, **When** I press Escape or click outside, **Then** the palette closes without inserting anything

---

### User Story 4 - Quick File Referencing (Priority: P2)

As a developer working with specific files, I need to quickly reference files in my chat messages by typing "@" so that I can provide context to the assistant without manually typing file paths or copying file contents.

**Why this priority**: File referencing is a common workflow need. This feature significantly improves efficiency by reducing manual work and enabling more precise communication with the assistant about specific code locations.

**Independent Test**: Can be fully tested by typing "@" in the input field and verifying that a file picker appears, allowing file selection with optional line ranges. Delivers immediate value by streamlining file context sharing.

**Acceptance Scenarios**:

1. **Given** I'm typing in the chat input, **When** I type "@", **Then** a file search modal appears
2. **Given** the file picker is open, **When** I type characters, **Then** the file list filters to show matching files
3. **Given** I've selected a file, **When** I specify a line range (e.g., "@file.ts:10-20"), **Then** only those lines are referenced
4. **Given** I have files in my workspace, **When** I drag and drop a file into the chat input, **Then** the file reference is added to my message
5. **Given** I need to reference multiple files, **When** I use "@" multiple times, **Then** each file reference is added to my message
6. **Given** I've added file references to my message, **When** I send the message, **Then** the assistant has access to the referenced file contents

---

### User Story 5 - Visual Operation Feedback (Priority: P2)

As a user waiting for assistant responses, I need clear visual indicators showing when the assistant is thinking or processing so that I know the system is working and can estimate when to expect results.

**Why this priority**: Feedback is essential for user experience. Without progress indicators, users may think the system has frozen or failed, leading to confusion and repeated requests. This feature provides reassurance and sets expectations.

**Independent Test**: Can be fully tested by sending a message to the assistant and verifying that a loading animation appears during processing and streaming. Delivers immediate value by improving perceived responsiveness.

**Acceptance Scenarios**:

1. **Given** I send a message to the assistant, **When** the assistant is processing, **Then** a loading animation appears
2. **Given** the assistant is streaming a response, **When** I look at the chat, **Then** I see a progress indicator showing streaming is in progress
3. **Given** I have configured thinking intensity preferences, **When** the assistant is processing, **Then** the indicator reflects the intensity level
4. **Given** the assistant completes streaming, **When** the response is fully received, **Then** the loading indicator disappears
5. **Given** multiple operations are happening, **When** I look at the chat, **Then** each operation has its own distinct progress indicator

---

### User Story 6 - Model Selection Control (Priority: P3)

As an advanced user with access to multiple models, I need to select which model (Opus, Sonnet, Haiku) to use for each conversation so that I can optimize for cost, speed, or capability based on my current task.

**Why this priority**: This is an advanced feature for power users. While valuable, it's not essential for basic functionality and can be added after core features are stable. Most users will use the default model.

**Independent Test**: Can be fully tested by using the model selection dropdown to switch between available models and verifying that subsequent messages use the selected model. Delivers value for users who need model flexibility.

**Acceptance Scenarios**:

1. **Given** I'm in a chat panel, **When** I open the model selection dropdown, **Then** I see all available models (Opus, Sonnet, Haiku, Default)
2. **Given** I select a different model, **When** I send my next message, **Then** that message is processed by the newly selected model
3. **Given** I switch models mid-conversation, **When** I look at the chat, **Then** a visual indicator shows which model was used for each message
4. **Given** I close and reopen a chat panel, **When** the panel restores, **Then** my model selection preference is preserved for that session
5. **Given** I want to configure model settings, **When** I click the model configuration link, **Then** I'm taken to the relevant settings page

---

### Edge Cases

- What happens when permission mode is changed while the assistant is already processing a file modification?
- How does the system handle diff display for binary files or extremely large files (>10,000 lines)?
- What happens when a file reference (@file.ts) points to a file that has been deleted or moved since the reference was created?
- How does the command palette handle conflicts between custom commands and built-in commands with the same name?
- What happens when model selection is changed mid-stream while the assistant is responding?
- How does the system handle file drag-and-drop when multiple files with the same name exist in different directories?
- What happens when "Always Allow" patterns conflict with explicit "Ask Before Edits" mode?

## Requirements *(mandatory)*

### Functional Requirements

#### Permission Modes (P1)

- **FR-001**: System MUST provide a toggle interface for switching between "Ask Before Edits", "Auto-Accept", and "Plan Mode" permission modes
- **FR-002**: System MUST display the current active permission mode with a persistent visual indicator in the chat panel
- **FR-003**: System MUST prompt for user approval before applying file modifications when "Ask Before Edits" mode is enabled
- **FR-004**: System MUST apply file modifications automatically without prompting when "Auto-Accept" mode is enabled
- **FR-005**: System MUST redirect assistant responses to plan document creation instead of immediate execution when "Plan Mode" is enabled
- **FR-006**: Users MUST be able to configure "Always Allow" patterns for specific tool commands that bypass permission prompts
- **FR-007**: System MUST provide a "YOLO mode" option that auto-accepts all changes without any prompts or warnings

#### Inline Diff Viewer (P1)

- **FR-008**: System MUST display complete file diffs inline within assistant messages when file modifications are proposed
- **FR-009**: System MUST apply syntax highlighting to diff content based on the file's programming language
- **FR-010**: System MUST show additions, deletions, and context lines with distinct visual styling
- **FR-011**: System MUST provide a button to open the diff in VS Code's native diff editor
- **FR-012**: System MUST intelligently truncate diffs that exceed 500 lines while preserving critical context
- **FR-013**: Users MUST be able to expand truncated diffs to view complete content
- **FR-014**: System MUST clearly label each diff with the affected file path

#### Slash Commands Modal (P2)

- **FR-015**: System MUST display an interactive command palette modal when user types "/" in the input field
- **FR-016**: Command palette MUST show all available built-in commands with descriptions and usage syntax
- **FR-017**: Command palette MUST filter displayed commands in real-time as user types additional characters
- **FR-018**: Users MUST be able to select a command from the palette using keyboard navigation or mouse click
- **FR-019**: System MUST insert the selected command into the chat input when user confirms selection
- **FR-020**: System MUST include custom user-defined commands in the command palette
- **FR-021**: Command palette MUST display command descriptions when user hovers or focuses on a command
- **FR-022**: Users MUST be able to dismiss the command palette by pressing Escape or clicking outside the modal

#### @ File Mentions (P2)

- **FR-023**: System MUST display a file search modal when user types "@" in the input field
- **FR-024**: File search MUST filter workspace files in real-time as user types additional characters
- **FR-025**: Users MUST be able to select a file from the search results to create a file reference
- **FR-026**: System MUST support line range syntax (e.g., "@file.ts:10-20") for referencing specific lines
- **FR-027**: Users MUST be able to drag and drop files from VS Code explorer into the chat input to create file references
- **FR-028**: System MUST support multiple file references within a single message
- **FR-029**: System MUST provide the contents of referenced files to the assistant when processing messages
- **FR-030**: File references MUST be visually distinct in the chat input (e.g., pill-style badges)

#### Thinking Indicator (P2)

- **FR-031**: System MUST display a loading animation when assistant is processing a request
- **FR-032**: System MUST display a streaming indicator when assistant is generating a response
- **FR-033**: Loading animations MUST be visually distinct from message content
- **FR-034**: System MUST hide loading indicators when assistant completes processing or streaming
- **FR-035**: Users MUST be able to configure thinking indicator intensity levels (subtle, normal, prominent)

#### Model Selection (P3)

- **FR-036**: System MUST provide a dropdown interface for selecting between available models (Opus, Sonnet, Haiku, Default)
- **FR-037**: System MUST use the selected model for all subsequent messages in the current session
- **FR-038**: System MUST persist model selection preference for each chat panel session
- **FR-039**: System MUST display a visual indicator showing which model was used for each assistant message
- **FR-040**: System MUST provide a visual confirmation when user switches models
- **FR-041**: System MUST include a link to model configuration settings in the model selection interface

### Key Entities

- **Permission Mode Configuration**: Represents user's current permission preferences (mode type, always-allow patterns, YOLO state), persisted per workspace
- **File Reference**: Represents a reference to a workspace file with optional line range, resolved to file path and content at message send time
- **Command Definition**: Represents available slash commands (name, description, usage syntax, custom flag), sourced from Claude Code integration
- **Model Preference**: Represents user's selected model for a chat session (model identifier, selection timestamp), persisted per panel session
- **Diff Display Data**: Represents file modification information (file path, additions, deletions, language, truncation state) formatted for inline display

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can switch between permission modes in under 3 clicks and see immediate visual confirmation
- **SC-002**: Users can review inline diffs for typical file changes (under 200 lines) without scrolling more than 3 screens
- **SC-003**: Users can discover and execute any available command using the slash command palette in under 10 seconds
- **SC-004**: Users can reference a file in their message using "@" syntax in under 5 seconds
- **SC-005**: 95% of users report feeling informed about operation progress through visual indicators
- **SC-006**: Users can switch models and see visual confirmation in under 2 seconds
- **SC-007**: Permission mode changes take effect immediately for the next tool execution with zero delay
- **SC-008**: File references resolve correctly 99% of the time when files exist in the workspace

## Dependencies & Assumptions *(mandatory)*

### Dependencies

- **Spec 002 (Claude Code Integration)**: This spec requires the Claude Code WebSocket integration to be complete, as permission modes, slash commands, and model selection all depend on the Claude Code protocol
- **VS Code Extension API**: Requires VS Code webview API for UI components and workspace file system access
- **Claude Code CLI**: Requires access to Claude Code's command definitions, permission system, and model routing capabilities

### Assumptions

- Users have Claude Code CLI installed and configured with CCR for multi-model access
- The workspace contains text-based files that can be referenced and diffed
- Users are familiar with basic VS Code concepts (diff editor, file explorer)
- Network latency for model switching is under 500ms for visual feedback to feel instant
- File references will primarily be used for text files (binary file handling is edge case)
- Most diffs will be under 500 lines; truncation threshold is a reasonable default for performance
- Users understand the implications of different permission modes (especially YOLO mode)
- Custom commands follow the same naming conventions as built-in commands to avoid conflicts
