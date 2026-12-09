import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

function readActiveRules(): string {
  if (fs.existsSync(rulesPath)) return fs.readFileSync(rulesPath, 'utf8');
  return fs.readFileSync(draftPath, 'utf8');
}

test('Phase 0 Security Spec: Default-deny global catch-all exists first', () => {
  const rules = readActiveRules();
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('Phase 0 Security Spec: Dirty Dozen guards exist in rules', () => {
  const rules = readActiveRules();
  // 1. Shadow field protection (hasOnly)
  assert.ok(rules.includes("data.keys().hasOnly(["), 'hasOnly guard required on create/update');
  // 2. Email verification requirement for privileged & write access
  assert.ok(rules.includes('request.auth.token.email_verified == true'), 'email_verified check required');
  // 3. Path variable hardening
  assert.ok(rules.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"), 'isValidId regex guard required');
  // 4. Server timestamp integrity
  assert.ok(rules.includes('incoming().created_at == request.time'), 'server timestamp check on create');
  assert.ok(rules.includes('incoming().updated_at == request.time'), 'server timestamp check on update');
  // 5. Action-based update allowlist
  assert.ok(rules.includes("affectedKeys().hasOnly(['status', 'updated_at'])"), 'moderation action allowlist');
  // 6. Relational existence checks for bookmarks and reports
  assert.ok(
    rules.includes('exists(/databases/$(database)/documents/notes/$(incoming().note_id))'),
    'orphan bookmark/report prevention required'
  );
  // 7. Terminal state locking on reports
  assert.ok(rules.includes("existing().status == 'Open'") && rules.includes("incoming().status == 'Resolved'"));
  // 8. PII isolation on user profile
  assert.ok(rules.includes('match /users/{userId}/private/profile'));
});

test('Phase 1 Blueprint Sync: All blueprint collections are protected by match blocks', () => {
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));
  const rules = readActiveRules();
  const collections = Object.keys(blueprint.firestore);
  assert.ok(collections.length >= 8);
  for (const colPath of collections) {
    const matchTarget = colPath.startsWith('/') ? colPath : `/${colPath}`;
    assert.ok(
      rules.includes(`match ${matchTarget}`),
      `Missing match block for blueprint path ${matchTarget}`
    );
  }
});

test('Phase 2 RBAC Hardening: Class Rep appeals and invites enforce non-escalation and terminal transitions', () => {
  const rules = readActiveRules();
  assert.ok(
    rules.includes("incoming().status == 'Pending'") &&
      rules.includes("existing().status == 'Pending'") &&
      rules.includes("incoming().status in ['Approved', 'Declined']"),
    'Class Rep appeals must start Pending and only transition Pending -> Approved/Declined by Class Reps'
  );
  assert.ok(
    rules.includes("get(/databases/$(database)/documents/class_rep_invites/$(incoming().invite_id)).data.email == request.auth.token.email.lower()"),
    'Invite claim must verify matching verified email on server'
  );
  assert.ok(
    rules.includes('incoming().created_by_uid == request.auth.uid'),
    'Custom subjects must bind created_by_uid to authenticated creator'
  );
  assert.ok(
    rules.includes("'dob', 'roll_number', 'phone', 'bio', 'avatar_url'") &&
      rules.includes('data.avatar_url.size() <= 300') &&
      rules.includes('data.bio.size() <= 240'),
    'Private user profile must strictly bound optional profile details and block oversized avatar blobs'
  );
});


