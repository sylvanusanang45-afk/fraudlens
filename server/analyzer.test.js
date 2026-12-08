
const test = require("node:test");
const assert = require("node:assert/strict");

const { analyzeEvidence } = require("./analyzer");

function getIndicatorNames(result) {
  return result.indicators.map((indicator) => indicator.name);
}

// 1. Obvious phishing
test("Test A: detects an obvious phishing message", () => {
  const content =
    "URGENT! Your bank account will be suspended within 2 hours. Confirm your password and security PIN immediately using https://bit.ly/account-check.";

  const result = analyzeEvidence({ content });

  assert.equal(result.assessment.score, 60);
  assert.equal(result.assessment.level, "medium");

  const names = getIndicatorNames(result);

  assert.ok(names.includes("Urgency or pressure"));
  assert.ok(names.includes("Sensitive information request"));
  assert.ok(names.includes("Unexpected verification request"));
  assert.ok(names.includes("Shortened link"));

  assert.equal(result.contextualConcerns.length, 0);
});

// 2. Suspicious business communication
test("Test B: detects a suspicious payment-process message", () => {
  const content = `Hello,

We recently updated our payment processing system. Your previous payment profile may need to be reviewed to avoid delays with upcoming transactions.

Please confirm that your account details are still valid using the secure review page below:

https://account-review.example.com/verify

If you have already completed this process, no further action is required.

Regards,
Accounts Support Team`;

  const result = analyzeEvidence({ content });

  assert.equal(result.assessment.score, 40);
  assert.equal(result.assessment.level, "medium");
  assert.equal(result.contextualConcerns.length, 3);

  const names = getIndicatorNames(result);

  assert.ok(names.includes("Unexpected verification request"));
  assert.ok(names.includes("External verification instruction"));
  assert.ok(names.includes("Generic sender identity"));
  assert.ok(names.includes("Unexpected payment process change"));
  assert.ok(names.includes("Unspecified account consequences"));

  assert.ok(
    result.extractedEvidence.urls.includes(
      "https://account-review.example.com/verify"
    )
  );
});

// 3. Legitimate banking notification
test("Test C: does not flag an ordinary banking notification", () => {
  const content = `Hello,

Your monthly account statement is now available in your banking app.

You can open the official app at any time to review your recent transactions. No action is required.

Thank you,
Customer Support`;

  const result = analyzeEvidence({ content });

  assert.equal(result.assessment.score, 0);
  assert.equal(result.assessment.level, "low");
  assert.equal(result.indicators.length, 0);
  assert.equal(result.contextualConcerns.length, 0);
});

// 4. Direct IP address
test("Detects a direct IP address link", () => {
  const result = analyzeEvidence({
    content: "Review this page: http://192.0.2.10/login",
  });

  assert.ok(
    getIndicatorNames(result).includes("Direct IP address link")
  );
});

// 5. Standalone IP address must not be extracted as a URL
test("Does not extract a standalone IP address as a URL", () => {
  const result = analyzeEvidence({
    content: "Suspicious IP address: 8.8.8.8",
  });

  assert.equal(result.extractedEvidence.urls.length, 0);
});

// 6. Empty evidence validation
test("Rejects empty evidence", () => {
  assert.throws(
    () => analyzeEvidence({ content: "   " }),
    /Please provide evidence to investigate/
  );
});

// 7. Character limit validation
test("Rejects evidence exceeding the character limit", () => {
  assert.throws(
    () => analyzeEvidence({ content: "a".repeat(20001) }),
    /Evidence exceeds the 20,000 character limit/
  );
});

// 8. Score boundaries
test("Keeps the score within the supported range", () => {
  const result = analyzeEvidence({
    content: "URGENT! Send money immediately. Your account will be closed.",
  });

  assert.ok(result.assessment.score >= 0);
  assert.ok(result.assessment.score <= 100);
});

// 9. Shortened links
test("Detects shortened links", () => {
  const result = analyzeEvidence({
    content: "Review your account here: https://tinyurl.com/account-review",
  });

  assert.ok(
    getIndicatorNames(result).includes("Shortened link")
  );
});

// 10. Encoded international domains
test("Detects encoded international domains", () => {
  const result = analyzeEvidence({
    content: "Visit https://xn--pple-43d.com/login",
  });

  assert.ok(
    getIndicatorNames(result).includes("Internationalized domain name")
  );
});

// 11. Unusual domain endings
test("Flags unusual domain endings for further scrutiny", () => {
  const result = analyzeEvidence({
    content: "Download your statement at https://invoice-check.zip",
  });

  assert.ok(
    getIndicatorNames(result).includes("Unusual domain ending")
  );
});

// 12. Credentials embedded in URLs
test("Detects credentials embedded in a URL", () => {
  const result = analyzeEvidence({
    content: "Visit https://user:password@example.com/login",
  });

  assert.ok(
    getIndicatorNames(result).includes("Unusual URL structure")
  );
});

// 13. Unique URL and email extraction
test("Extracts unique links and email addresses", () => {
  const result = analyzeEvidence({
    content: `Contact support at help@example.com.
    You can also email help@example.com.
    Visit https://example.org/account and https://example.org/account.`,
  });

  assert.deepEqual(result.extractedEvidence.emailAddresses, [
    "help@example.com",
  ]);

  assert.deepEqual(result.extractedEvidence.urls, [
    "https://example.org/account",
  ]);
});

// 14. Phone number extraction
test("Extracts phone number candidates", () => {
  const result = analyzeEvidence({
    content: "Call our support line at +1 202 555 0147.",
  });

  assert.ok(
    result.extractedEvidence.phoneNumbers.length > 0
  );
});

// 15. Routine banking verification
test("Does not flag a routine banking account verification notice", () => {
  const result = analyzeEvidence({
    content:
      "Your account details were updated. To keep your contact information current, please verify your account in the official banking app. You can also contact support using the number on your bank card.",
  });

  assert.equal(result.indicators.length, 0);
});

// 16. Routine payment confirmation
test("Does not flag a routine payment confirmation", () => {
  const result = analyzeEvidence({
    content:
      "Your payment of GHS 250.00 was successful. Transaction ID: TXN123456. Thank you for using our service.",
  });

  assert.equal(result.indicators.length, 0);
});

// 17. Routine password reset
test("Does not flag a routine password reset confirmation", () => {
  const result = analyzeEvidence({
    content:
      "Your password was successfully changed. If you made this change, no further action is required. If you did not make this change, open the official app directly and contact support.",
  });

  assert.equal(result.indicators.length, 0);
});

// 18. Password request
test("Detects a request to share a password", () => {
  const result = analyzeEvidence({
    content: "Please share your password to verify your account.",
  });

  assert.ok(
    result.indicators.some(
      (item) => item.name === "Sensitive information request"
    )
  );
});

// 19. Verification code request
test("Detects a request to enter a verification code", () => {
  const result = analyzeEvidence({
    content: "Enter your OTP to complete the verification process.",
  });

  assert.ok(
    result.indicators.some(
      (item) => item.name === "Sensitive information request"
    )
  );
});

// 20. Login credentials request
test("Detects a request to provide login credentials", () => {
  const result = analyzeEvidence({
    content: "Provide your login credentials to restore access.",
  });

  assert.ok(
    result.indicators.some(
      (item) => item.name === "Sensitive information request"
    )
  );
});

// 21. Bank impersonation
test("Detects a bank message directing users to an external verification link", () => {
  const result = analyzeEvidence({
    content:
      "Your bank account requires verification. Click https://secure-bank-verification.com to confirm your account immediately.",
  });

  assert.ok(result.indicators.length > 0);
  assert.ok(
    result.indicators.some(
      (item) =>
        item.name === "Unexpected verification request" ||
        item.name === "External verification instruction" ||
        item.name === "Urgency or pressure"
    )
  );
});

// 22. Delivery payment request
test("Detects a suspicious delivery payment request", () => {
  const result = analyzeEvidence({
    content:
      "Your package is on hold. Pay a small delivery fee immediately using this link: https://delivery-payment-check.com",
  });

  assert.ok(result.indicators.length > 0);
});

// 23. Legitimate banking app instruction
test("Does not flag a normal instruction to use the official banking app", () => {
  const result = analyzeEvidence({
    content:
      "Your monthly bank statement is ready. Open your official banking app directly to review your transactions.",
  });

  assert.equal(result.indicators.length, 0);
});

// 24. Changed payment details
test("Detects an unexpected change to company payment details", () => {
  const result = analyzeEvidence({
    content:
      "We have changed our company bank account. Please send all future invoice payments to this new account immediately.",
  });

  assert.ok(
    result.indicators.some(
      (item) =>
        item.name === "Payment destination change" ||
        item.name === "Urgency or pressure"
    )
  );
});

// 25. Financial or account-themed domain
test("Detects a domain combining financial and verification wording", () => {
  const result = analyzeEvidence({
    content:
      "Review your account at https://secure-bank-verification.com/login",
  });

  assert.ok(
    getIndicatorNames(result).includes(
      "Financial or account-themed domain"
    )
  );
});

// 26. Ordinary domain with account-related wording
test("Does not flag a generic account review domain by itself", () => {
  const result = analyzeEvidence({
    content:
      "Please review the information at https://account-review.example.com/verify",
  });

  assert.ok(
    !getIndicatorNames(result).includes(
      "Financial or account-themed domain"
    )
  );
});

// 27. Fake bank message requesting an OTP
test("Detects a fake bank message requesting an OTP", () => {
  const result = analyzeEvidence({
    content:
      "URGENT: Your bank account will be suspended today. Enter your OTP and password immediately to restore access: https://bank-secure-verification.com/login",
  });

  const names = getIndicatorNames(result);

  assert.ok(names.includes("Sensitive information request"));
  assert.ok(names.includes("Urgency or pressure"));
  assert.ok(result.assessment.score > 0);
});

// 28. Mobile money wallet scam
test("Detects a mobile money message requesting an OTP", () => {
  const result = analyzeEvidence({
    content:
      "MTN MoMo notice: Your wallet will be suspended. Share your OTP immediately to prevent losing access.",
  });

  assert.ok(result.indicators.length > 0);
  assert.ok(
    getIndicatorNames(result).includes(
      "Sensitive information request"
    )
  );
});

// 29. Fake delivery fee request
test("Detects a suspicious delivery fee request", () => {
  const result = analyzeEvidence({
    content:
      "Your parcel is being held because of an unpaid delivery fee. Pay a small fee immediately using https://delivery-payment-check.com/fee to release your package.",
  });

  assert.ok(result.indicators.length > 0);
});

// 30. Business email compromise
test("Detects an unexpected change to supplier payment instructions", () => {
  const result = analyzeEvidence({
    content:
      "Hello Accounts Team, our company has changed its bank account. Please send all future invoice payments to this new account immediately. Thank you.",
  });

  assert.ok(
    getIndicatorNames(result).includes(
      "Payment destination change"
    )
  );
});

// 31. Legitimate mobile money notification
test("Does not flag a routine mobile money payment confirmation", () => {
  const result = analyzeEvidence({
    content:
      "MTN MoMo: You have successfully sent GHS 50.00 to John. Transaction ID: MM123456. Your new wallet balance is GHS 120.00. Thank you for using MTN MoMo.",
  });

  assert.equal(result.indicators.length, 0);
  assert.equal(result.assessment.score, 0);
});

// ==========================================
// BUSINESS EMAIL COMPROMISE TEST SCENARIOS
// ==========================================

// 32. Supplier invoice with revised beneficiary details
test("Detects revised beneficiary details in a supplier invoice", () => {
  const result = analyzeEvidence({
    content:
      "Hello Accounts Team, please review the attached invoice. Our beneficiary account details have been revised. Update your vendor records and use the new beneficiary account for all outstanding invoices.",
  });

  assert.ok(
    getIndicatorNames(result).includes(
      "Payment destination change"
    )
  );
});

// 33. Executive impersonation and urgent transfer
test("Detects suspicious executive payment instructions", () => {
  const result = analyzeEvidence({
    content:
      "I'm the CEO. I need you to urgently process a wire transfer of GHS 85,000 to the account I will send shortly. Keep this confidential until the transaction is completed.",
  });

  const names = getIndicatorNames(result);

  assert.ok(names.includes("Urgency or pressure"));
  assert.ok(names.includes("Payment pressure"));
  assert.ok(names.includes("Unusual secrecy request"));
});

// 34. Supplier requests redirection of future payments
test("Detects a request to redirect future supplier payments", () => {
  const result = analyzeEvidence({
    content:
      "Please redirect all future supplier payments and outstanding invoice remittances to the revised beneficiary account listed in this message.",
  });

  assert.ok(
    getIndicatorNames(result).includes(
      "Payment destination change"
    )
  );
});

// 35. Legitimate invoice with ordinary payment instructions
test("Does not flag an ordinary supplier invoice with payment instructions", () => {
  const result = analyzeEvidence({
    content:
      "Hello Accounts Team, attached is invoice INV-2026-104 for the office equipment delivered last week. Payment is due within 30 days. Please use the bank details already listed on our approved supplier invoice. Thank you.",
  });

  assert.equal(result.indicators.length, 0);
  assert.equal(result.assessment.score, 0);
});
