---
Date Created: 2026-01-05T18:35:00Z
Date Updated: 2026-01-05T18:35:00Z
---

# Multi-Window Isolation Test Plan

**User Story**: User Story 2 - Independent Chat Sessions per Window
**Status**: Ready for Testing
**Tester**: User

## Test Objective

Verify that Open Chat maintains independent chat sessions across multiple VS Code windows without cross-contamination of conversations.

## Prerequisites

- Open Chat extension installed and active
- CCR running at http://127.0.0.1:3456
- At least 2 VS Code windows available for testing

## Test Cases

### Test Case 1: Two Windows, Different Messages

**Acceptance Scenario**: Given two VS Code windows are open with the extension active, When I send "Hello from Window 1" in the first window, Then the second window does not show this message.

**Steps**:
1. Open VS Code Window 1
2. Run "Open Chat: New Chat" command (Cmd+Shift+N)
3. Send message: "Hello from Window 1"
4. Wait for response
5. Open VS Code Window 2 (separate process)
6. Run "Open Chat: New Chat" command
7. Send message: "Hello from Window 2"
8. Wait for response

**Expected Results**:
- ✅ Window 1 shows only "Hello from Window 1" and its response
- ✅ Window 2 shows only "Hello from Window 2" and its response
- ✅ No message leakage between windows
- ✅ Both panels maintain independent conversation history

**Actual Results**: [TO BE FILLED BY TESTER]

---

### Test Case 2: Panel Persistence Across Window Reloads

**Acceptance Scenario**: Given I have chat history in Window 1, When I close and reopen Window 1, Then Window 1's history is preserved and Window 2's history remains unchanged.

**Steps**:
1. Continue from Test Case 1 (both windows have chat history)
2. In Window 1, verify message "Hello from Window 1" is visible
3. Close Window 1 entirely (not just the panel)
4. Reopen Window 1 (same workspace)
5. Verify Window 1's chat panel restored with message history
6. Switch to Window 2
7. Verify Window 2's chat panel still shows "Hello from Window 2"

**Expected Results**:
- ✅ Window 1 reopens with "Hello from Window 1" conversation intact
- ✅ Window 2 conversation remains unchanged during Window 1 reload
- ✅ No cross-contamination after reload
- ✅ Panel tabs persist in both windows

**Actual Results**: [TO BE FILLED BY TESTER]

---

### Test Case 3: Four Windows, Four Different Conversations

**Acceptance Scenario**: Given four VS Code windows are open, When I conduct different conversations in each, Then all four maintain completely separate chat histories.

**Steps**:
1. Open 4 VS Code windows (separate processes)
2. In each window, run "Open Chat: New Chat" command
3. Send unique messages to each window:
   - Window 1: "Test message 1"
   - Window 2: "Test message 2"
   - Window 3: "Test message 3"
   - Window 4: "Test message 4"
4. Wait for all responses
5. Cycle through all 4 windows and verify each shows only its own conversation

**Expected Results**:
- ✅ Window 1 shows only "Test message 1" and response
- ✅ Window 2 shows only "Test message 2" and response
- ✅ Window 3 shows only "Test message 3" and response
- ✅ Window 4 shows only "Test message 4" and response
- ✅ No cross-contamination between any windows
- ✅ All conversations remain independent

**Actual Results**: [TO BE FILLED BY TESTER]

---

### Test Case 4: Multiple Panels Per Window + Multi-Window

**Acceptance Scenario**: Advanced test combining multi-panel (within window) and multi-window isolation.

**Steps**:
1. Open 2 VS Code windows
2. In Window 1:
   - Create Panel A: Send "Window 1 - Panel A"
   - Create Panel B: Send "Window 1 - Panel B"
3. In Window 2:
   - Create Panel C: Send "Window 2 - Panel C"
   - Create Panel D: Send "Window 2 - Panel D"
4. Wait for all responses
5. Verify isolation:
   - Window 1 Panel A shows only its conversation
   - Window 1 Panel B shows only its conversation
   - Window 2 Panel C shows only its conversation
   - Window 2 Panel D shows only its conversation

**Expected Results**:
- ✅ Each of 4 panels maintains independent conversation
- ✅ No cross-contamination within same window (Panel A ≠ Panel B)
- ✅ No cross-contamination across windows (Window 1 ≠ Window 2)
- ✅ All panels persist correctly when windows reload

**Actual Results**: [TO BE FILLED BY TESTER]

---

## Test Summary

| Test Case | Status | Pass/Fail | Notes |
|-----------|--------|-----------|-------|
| TC1: Two Windows, Different Messages | ⏳ Pending | - | |
| TC2: Panel Persistence Across Reloads | ⏳ Pending | - | |
| TC3: Four Windows, Four Conversations | ⏳ Pending | - | |
| TC4: Multi-Panel + Multi-Window | ⏳ Pending | - | |

## Known Limitations

Based on WebviewPanel architecture:
- Each VS Code window is a separate process (expected to provide natural isolation)
- Panels serialize/deserialize independently per window
- WebView state (getState/setState) is scoped to the webview instance

## Potential Issues to Watch For

1. **Shared state bugs** - Are panels accidentally sharing state through extension host?
2. **Process isolation** - Are VS Code windows truly independent or sharing memory?
3. **Panel serialization** - Do deserialized panels restore to wrong window?
4. **Message routing** - Are WebSocket/CCR responses getting routed to wrong panel?

## Success Criteria

✅ All 4 test cases pass
✅ No cross-contamination detected in any scenario
✅ Panel persistence works independently per window
✅ User confirms multi-window workflow functions as expected

## Failure Criteria

❌ Any message appears in wrong window
❌ Conversation history leaks between windows
❌ Panel restoration fails or restores to wrong window
❌ CCR responses route to wrong panel

---

## Notes for Tester

- Use different workspace folders for different windows if possible (clearer separation)
- Check Developer Console for any errors during testing
- Take screenshots if issues are found
- Test with both same workspace and different workspaces
