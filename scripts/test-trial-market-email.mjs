import assert from "node:assert/strict";
import { canUseMarket, shouldShowEmailConfirmation } from "../src/lib/plan.ts";

const now = new Date("2026-12-29T12:00:00.000Z");
const inTrial = {
  plan: "premium",
  premiumSource: "trial",
  premiumUntil: new Date("2027-01-05T12:00:00.000Z"),
  emailVerifiedAt: null,
  emailVerified: false,
  pendingEmail: null,
};
const trialExpired = {
  ...inTrial,
  premiumUntil: new Date("2026-12-28T12:00:00.000Z"),
};
const verified = {
  ...trialExpired,
  emailVerifiedAt: new Date("2026-12-27T12:00:00.000Z"),
  emailVerified: true,
};
const paidUnverified = {
  plan: "premium",
  premiumSource: "payment",
  premiumUntil: new Date("2027-01-29T12:00:00.000Z"),
  emailVerifiedAt: null,
  emailVerified: false,
  pendingEmail: null,
};

// Teste ativo sem confirmar: mercado liberado, sem card no Balanço.
assert.equal(canUseMarket(inTrial, now), true);
assert.equal(shouldShowEmailConfirmation(inTrial, now), false);

// Teste vencido sem confirmar: mercado bloqueado e card aparece.
assert.equal(canUseMarket(trialExpired, now), false);
assert.equal(shouldShowEmailConfirmation(trialExpired, now), true);

// E-mail confirmado: sem card. Premium pago confirmado usa mercado;
// Premium pago sem confirmar continua bloqueado fora do teste.
assert.equal(shouldShowEmailConfirmation(verified, now), false);
assert.equal(canUseMarket({ ...verified, plan: "premium", premiumSource: "payment", premiumUntil: new Date("2027-01-29T12:00:00.000Z") }, now), true);
assert.equal(canUseMarket(paidUnverified, now), false);
assert.equal(shouldShowEmailConfirmation(paidUnverified, now), true);

console.log("trial-market-email: ok");
