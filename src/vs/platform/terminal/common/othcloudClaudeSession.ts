/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

/**
 * OTerminal: every Claude Code terminal owns one Claude session, so that a terminal brought back
 * after the application was closed continues its conversation instead of starting a new one.
 *
 * The workbench gives a new Claude terminal a session id in this environment variable. It is part
 * of the launch configuration that is stored with the terminal, so it is still there when the
 * terminal's process is created again.
 */
export const OTHCLOUD_CLAUDE_SESSION_ID_ENV = 'OTERMINAL_CLAUDE_SESSION_ID';

/**
 * Set by the pty service each time the process is created: {@link OthcloudClaudeSessionFlag.New}
 * while Claude has no conversation saved under the id, {@link OthcloudClaudeSessionFlag.Resume}
 * once it has. Profiles that start Claude through a shell (the built-in "Claude" profiles) pass
 * this flag and the id on to `claude`.
 */
export const OTHCLOUD_CLAUDE_SESSION_FLAG_ENV = 'OTERMINAL_CLAUDE_SESSION_FLAG';

export const enum OthcloudClaudeSessionFlag {
	New = '--session-id',
	Resume = '--resume',
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Claude Code only accepts UUIDs as session ids; the id also ends up in a file name. */
export function isOthcloudClaudeSessionId(value: unknown): value is string {
	return typeof value === 'string' && UUID_PATTERN.test(value);
}
