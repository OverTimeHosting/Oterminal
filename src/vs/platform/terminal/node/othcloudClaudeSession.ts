/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import * as fs from 'fs';
import { homedir } from 'os';
import { join } from '../../../base/common/path.js';
import { IProcessEnvironment } from '../../../base/common/platform.js';
import { IShellLaunchConfig } from '../common/terminal.js';
import { isOthcloudClaudeSessionId, OTHCLOUD_CLAUDE_SESSION_FLAG_ENV, OTHCLOUD_CLAUDE_SESSION_ID_ENV, OthcloudClaudeSessionFlag } from '../common/othcloudClaudeSession.js';

/**
 * OTerminal: called for every terminal process that is about to be created, including the ones
 * recreated for terminals that are restored after the application was closed.
 *
 * A terminal that carries a Claude session id is started with `--session-id <id>` the first time
 * and with `--resume <id>` from then on, so a restored Claude terminal picks its conversation up
 * again. `env` is updated in place; the returned launch config is a copy when its arguments had to
 * change.
 */
export async function resolveOthcloudClaudeSession(shellLaunchConfig: IShellLaunchConfig, env: IProcessEnvironment): Promise<IShellLaunchConfig> {
	const sessionId = env[OTHCLOUD_CLAUDE_SESSION_ID_ENV];
	if (!isOthcloudClaudeSessionId(sessionId)) {
		return shellLaunchConfig;
	}

	const flag = await hasSavedConversation(sessionId, env) ? OthcloudClaudeSessionFlag.Resume : OthcloudClaudeSessionFlag.New;
	env[OTHCLOUD_CLAUDE_SESSION_FLAG_ENV] = flag;

	// Terminals that run `claude` directly have the flag in their arguments
	const args = shellLaunchConfig.args;
	if (!Array.isArray(args)) {
		return shellLaunchConfig;
	}
	const index = args.findIndex((arg, i) => arg === sessionId && i > 0 && (args[i - 1] === OthcloudClaudeSessionFlag.New || args[i - 1] === OthcloudClaudeSessionFlag.Resume));
	if (index === -1 || args[index - 1] === flag) {
		return shellLaunchConfig;
	}
	const newArgs = [...args];
	newArgs[index - 1] = flag;
	return { ...shellLaunchConfig, args: newArgs };
}

/**
 * Claude Code saves a conversation as `<config dir>/projects/<folder>/<session id>.jsonl` once it
 * has its first message. Resuming an id without one fails, and starting a new session under an id
 * that has one fails as well, hence the check.
 */
async function hasSavedConversation(sessionId: string, env: IProcessEnvironment): Promise<boolean> {
	const projects = join(env['CLAUDE_CONFIG_DIR'] || join(homedir(), '.claude'), 'projects');
	let folders: string[];
	try {
		folders = await fs.promises.readdir(projects);
	} catch {
		return false;
	}
	const found = await Promise.all(folders.map(async folder => {
		try {
			await fs.promises.access(join(projects, folder, `${sessionId}.jsonl`));
			return true;
		} catch {
			return false;
		}
	}));
	return found.includes(true);
}
