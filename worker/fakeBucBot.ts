// A stand-in for the BUC_BOT binding (bucBot.ts), for the Worker's tests. Each call is recorded as
// { method: 'RPC', url: 'buc-bot/<method>', body: <argument> } in the test's own call list;
// wikiMember's record also has `opts`, its second argument (`{ fresh: true }` on writes).
import type { AnnounceResult, BucBotApi, WikiEdit, WikiMemberAnswer } from './bucBot.ts';

export interface FakeBucBotOptions {
  /** Whether the user is in the server now (default: yes). */
  member?: () => boolean;
  /** Whether a member holds the Wiki Editor role now (default: yes). */
  editor?: () => boolean;
  displayName?: string;
  avatarUrl?: string;
  /** When Discord gave the answer (default: now). null: no time. */
  syncedAt?: () => number | null;
  /** Replaces wikiMember (to answer something else, or throw); the call is still recorded. */
  wikiMember?: () => Promise<WikiMemberAnswer>;
  announce?: (edit: WikiEdit) => AnnounceResult | Promise<AnnounceResult>;
}

export function fakeBucBot(o: FakeBucBotOptions, calls: Array<{ method: string; url: string; body?: any; opts?: any }>, now: () => number): BucBotApi {
  return {
    async wikiMember(userId, opts) {
      calls.push({ method: 'RPC', url: 'buc-bot/wikiMember', body: userId, opts });
      if (o.wikiMember) return o.wikiMember();
      const syncedAt = o.syncedAt ? o.syncedAt() : now();
      const inServer = o.member ? o.member() : true;
      const editor = o.editor ? o.editor() : true;
      return {
        syncedAt,
        member: inServer ? { editor, displayName: o.displayName ?? 'Buc the Editor', avatarUrl: o.avatarUrl ?? 'https://cdn.discordapp.com/embed/avatars/0.png' } : null,
      };
    },
    async announceWikiEdit(edit) {
      calls.push({ method: 'RPC', url: 'buc-bot/announceWikiEdit', body: edit });
      return o.announce ? o.announce(edit) : { ok: true };
    },
  };
}
