
const test = require("node:test");
const assert = require("node:assert/strict");

const { analyzeEvidence } = require("./analyzer");

const positiveCases = [
  // Phishing and credential theft
  {
    name: "Detects an urgent password request",
    content: "Your account is at risk. Immediately provide your password to restore access.",
    expected: ["Sensitive information request", "Urgency or pressure"],
  },
  {
    name: "Detects a request to disclose a one-time password",
    content: "Reply with your OTP to prevent your account from being suspended.",
    expected: ["Sensitive information request", "Account threat"],
  },
  {
    name: "Detects a request for a banking PIN",
    content: "Send us your PIN number to complete this verification.",
    expected: ["Sensitive information request"],
  },
  {
    name: "Detects a request for login credentials",
    content: "Please submit your login credentials to unlock your account.",
    expected: ["Sensitive information request"],
  },
  {
    name: "Detects a request for a recovery code",
    content: "Send your recovery code to our support team so we can restore your account.",
    expected: ["Sensitive information request"],
  },
  {
    name: "Detects a request to share a password",
    content: "Please share your password with our security team.",
    expected: ["Sensitive information request"],
  },
  {
    name: "Detects an account suspension threat",
    content: "Your account has been locked. Verify your identity immediately.",
    expected: ["Account threat", "Urgency or pressure"],
  },
  {
    name: "Detects an account closure threat",
    content: "Your account will be closed unless you confirm your details today.",
    expected: ["Account threat"],
  },
  {
    name: "Detects a final-warning pressure tactic",
    content: "Final warning. Act now to avoid losing access.",
    expected: ["Urgency or pressure"],
  },
  {
    name: "Detects an immediate action demand",
    content: "You must act immediately to prevent this transaction from being cancelled.",
    expected: ["Urgency or pressure"],
  },

  // Payment scams
  {
    name: "Detects a wire transfer demand",
    content: "Please make a wire transfer of GHS 12,000 to complete this transaction.",
    expected: ["Payment pressure"],
  },
  {
    name: "Detects a request to send money immediately",
    content: "Send money immediately to release your package.",
    expected: ["Payment pressure"],
  },
  {
    name: "Detects a payment-required message",
    content: "Payment required. Pay now to avoid cancellation.",
    expected: ["Payment pressure", "Urgency or pressure"],
  },
  {
    name: "Detects an unexpected bank transfer request",
    content: "Make a bank transfer to the account provided below.",
    expected: ["Payment pressure"],
  },
  {
    name: "Detects a suspicious deposit demand",
    content: "Deposit now to secure your allocation.",
    expected: ["Payment pressure"],
  },
  {
    name: "Detects a delivery release payment request",
    content: "Your parcel is on hold. Send payment to release it immediately.",
    expected: ["Payment pressure", "Urgency or pressure"],
  },
  {
    name: "Detects a customs payment pressure message",
    content: "Payment required. Pay immediately to release your imported goods.",
    expected: ["Payment pressure", "Urgency or pressure"],
  },
  {
    name: "Detects a recruitment processing fee",
    content: "You have been selected. Pay the processing fee to secure your job placement.",
    expected: ["Recruitment fee request"],
  },
  {
    name: "Detects a job registration fee",
    content: "All successful applicants must pay a registration fee before employment begins.",
    expected: ["Recruitment fee request"],
  },
  {
    name: "Detects a training fee demand",
    content: "Pay a training fee before your job offer can be activated.",
    expected: ["Recruitment fee request"],
  },

  // Business Email Compromise and payment redirection
  {
    name: "Detects a revised supplier bank account",
    content: "Our company has updated its bank account details. Use this account instead for future payments.",
    expected: ["Payment destination change"],
  },
  {
    name: "Detects a changed company bank account",
    content: "Our company bank account has changed. Please use the new details for future invoices.",
    expected: ["Payment destination change"],
  },
  {
    name: "Detects revised beneficiary details",
    content: "Our beneficiary account details have been revised. Update your vendor records and use the new beneficiary account for all outstanding invoices.",
    expected: ["Payment destination change"],
  },
  {
    name: "Detects redirected future supplier payments",
    content: "Please redirect all future supplier payments and outstanding invoice remittances to the revised beneficiary account listed in this message.",
    expected: ["Payment destination change"],
  },
  {
    name: "Detects a request to use a new payment account",
    content: "We have new payment details. Use this account instead for the next invoice.",
    expected: ["Payment destination change"],
  },
  {
    name: "Detects updated banking details",
    content: "Our banking details have been updated. Please send future payments to the new bank account.",
    expected: ["Payment destination change"],
  },
  {
    name: "Detects a changed company account",
    content: "The company has changed its bank account. Please update your records.",
    expected: ["Payment destination change"],
  },
  {
    name: "Detects urgent payment redirection",
    content: "Urgently redirect all future supplier payments to our new bank account.",
    expected: ["Payment destination change", "Urgency or pressure"],
  },
  {
    name: "Detects an executive-style urgent transfer",
    content: "I'm the CEO. I need you to urgently process a wire transfer of GHS 85,000 to the account I will send shortly. Keep this confidential until the transaction is completed.",
    expected: ["Urgency or pressure", "Payment pressure", "Unusual secrecy request"],
  },
  {
    name: "Detects confidential payment instructions",
    content: "Keep this confidential. Make a bank transfer before the end of the day.",
    expected: ["Unusual secrecy request", "Payment pressure"],
  },
  {
    name: "Detects an unusual payment procedure change",
    content: "Our payment process has changed. Please verify your account details through the new payment portal.",
    expected: ["Unexpected payment process change", "Unexpected verification request"],
  },

  // Social engineering and manipulation
  {
    name: "Detects a secrecy request",
    content: "Do not tell anyone about this transaction. Keep it secret until it is complete.",
    expected: ["Unusual secrecy request"],
  },
  {
    name: "Detects an attractive guaranteed return",
    content: "Invest today and receive guaranteed returns with 100% profit.",
    expected: ["Unusually attractive financial offer"],
  },
  {
    name: "Detects a double-your-money promise",
    content: "Double your money in seven days with our risk-free investment.",
    expected: ["Unusually attractive financial offer"],
  },
  {
    name: "Detects a generic support identity with verification",
    content: "The security team needs you to verify your account details immediately.",
    expected: ["Generic sender identity", "Unexpected verification request", "Urgency or pressure"],
  },
  {
    name: "Detects an external verification instruction",
    content: "Visit the verification page to confirm your account information.",
    expected: ["External verification instruction"],
  },
  {
    name: "Detects a verification request paired with an external page",
    content: "Please verify your account details using the secure page linked in this message.",
    expected: ["Unexpected verification request", "External verification instruction"],
  },

  // Additional threat categories we want the analyzer to learn
  {
    name: "Detects a gift-card payment demand",
    content: "Purchase five gift cards and send us the redemption codes to complete the payment.",
    expected: ["Gift card payment request"],
  },
  {
    name: "Detects a cryptocurrency payment demand",
    content: "Send the required funds to this Bitcoin wallet to unlock your account.",
    expected: ["Cryptocurrency payment request"],
  },
  {
    name: "Detects a request to install remote access software",
    content: "Install AnyDesk and share your access code so our support agent can fix your banking problem.",
    expected: ["Remote access request"],
  },
  {
    name: "Detects a request to disclose a remote access code",
    content: "Give our technician your TeamViewer access code so we can access your computer.",
    expected: ["Remote access request"],
  },
  {
    name: "Detects payroll bank detail redirection",
    content: "All employee salaries must now be paid into the new payroll account. Update the payroll banking details immediately.",
    expected: ["Payroll redirection"],
  },
  {
    name: "Detects an unexpected QR payment request",
    content: "Scan this QR code and complete the payment to prevent your account from being blocked.",
    expected: ["QR code payment request"],
  },
  {
    name: "Detects a request to buy cryptocurrency to pay a fee",
    content: "Purchase cryptocurrency and transfer it to the wallet address provided to release your funds.",
    expected: ["Cryptocurrency payment request"],
  },
  {
    name: "Detects an invoice bank-detail substitution",
    content: "The attached invoice contains our revised beneficiary account. Replace the previous account before processing payment.",
    expected: ["Payment destination change"],
  },
  {
    name: "Detects a request to change payroll deposits",
    content: "Please change my salary deposit account to the new bank account below.",
    expected: ["Payroll redirection"],
  },
  {
    name: "Detects an unexpected request for identity documents",
    content: "Send a copy of your passport and national ID to this email address to verify your account.",
    expected: ["Sensitive identity information request"],
  },
  {
    name: "Detects a request for a seed phrase",
    content: "Provide your wallet recovery phrase to restore access to your cryptocurrency account.",
    expected: ["Sensitive information request"],
  },
  {
    name: "Detects a suspicious bank impersonation domain",
    content: "Your account requires verification. Visit https://secure-bank-verification.com/login immediately.",
    expected: ["Financial or account-themed domain"],
  },
];

const negativeCases = [
  // Ordinary banking notifications
  {
    name: "Does not flag an ordinary bank balance notification",
    content: "Your account balance as of today is GHS 2,450. No action is required.",
  },
  {
    name: "Does not flag a routine transaction confirmation",
    content: "Your bank transfer of GHS 250 to Ama Mensah was successful.",
  },
  {
    name: "Does not flag a normal mobile money receipt",
    content: "You have received GHS 100. Your new mobile money balance is GHS 420.",
  },
  {
    name: "Does not flag a normal card transaction alert",
    content: "Your debit card was used for a purchase of GHS 75 at a supermarket.",
  },
  {
    name: "Does not flag a legitimate password reset confirmation",
    content: "Your password was successfully changed. If you did not make this change, contact your bank using the number on your card.",
  },
  {
    name: "Does not flag a legitimate OTP delivery notification",
    content: "Your one-time password is 123456. Do not share this code with anyone. It expires in five minutes.",
  },
  {
    name: "Does not flag a routine account verification notice",
    content: "Please visit your nearest branch with valid identification if you need to update your account details.",
  },
  {
    name: "Does not flag a normal official app instruction",
    content: "For your security, open the official banking app directly to review your account information.",
  },

  // Ordinary business communication
  {
    name: "Does not flag an ordinary supplier invoice",
    content: "Attached is invoice INV-2026-104 for the office equipment delivered last week. Payment is due within 30 days. Please use the bank details already listed on our approved supplier invoice.",
  },
  {
    name: "Does not flag an ordinary invoice payment reminder",
    content: "This is a friendly reminder that invoice INV-104 is due on 30 November. Please contact our accounts team if you have any questions.",
  },
  {
    name: "Does not flag a normal supplier onboarding message",
    content: "Welcome to our supplier network. Please complete the vendor registration form and submit it to our procurement department.",
  },
  {
    name: "Does not flag a legitimate payroll notification",
    content: "November salaries have been processed and should appear in employee accounts according to your bank's processing schedule.",
  },
  {
    name: "Does not flag a routine salary deposit confirmation",
    content: "Your monthly salary has been deposited into your registered bank account.",
  },
  {
    name: "Does not flag a normal invoice attachment notice",
    content: "Please find attached the invoice for the services delivered this month. Let us know if you need any clarification.",
  },
  {
    name: "Does not flag a legitimate payment schedule update",
    content: "Our finance department has updated the payment calendar. The next scheduled supplier payment run will take place on Friday.",
  },
  {
    name: "Does not flag a routine bank detail verification through a known contact",
    content: "As discussed during our meeting, please confirm that the bank details already stored in our approved vendor system are correct.",
  },
  {
    name: "Does not flag an ordinary urgent business deadline",
    content: "Please send the quarterly report today because the management review is scheduled for tomorrow morning.",
  },
  {
    name: "Does not flag a normal confidential business discussion",
    content: "Please keep the draft acquisition proposal confidential until the board has completed its review.",
  },
  {
    name: "Does not flag a normal investment disclaimer",
    content: "All investments carry risk. Past performance does not guarantee future returns. Review the product documents before making a decision.",
  },
  {
    name: "Does not flag a legitimate recruitment process notice",
    content: "Your application has progressed to the interview stage. There are no fees associated with this recruitment process.",
  },
  {
    name: "Does not flag a routine company bank account mention",
    content: "Our company bank account is available for viewing on the monthly financial statement.",
  },

  // Ordinary security guidance
  {
    name: "Does not flag advice never to share an OTP",
    content: "Never share your OTP, PIN or password with anyone, including people claiming to work for your bank.",
  },
  {
    name: "Does not flag a security awareness warning",
    content: "Be careful with urgent payment requests. Always verify unusual bank account changes through a trusted contact.",
  },
  {
    name: "Does not flag a normal remote support disclaimer",
    content: "Our support team will never ask you to install remote access software or share your computer access code.",
  },
  {
    name: "Does not flag a legitimate cryptocurrency risk warning",
    content: "Cryptocurrency transactions are irreversible. Never disclose your wallet recovery phrase or private keys.",
  },
  {
    name: "Does not flag a routine delivery notification",
    content: "Your package has arrived at the local distribution centre. We will notify you when it is out for delivery.",
  },
];

for (const scenario of positiveCases) {
  test(`[POSITIVE] ${scenario.name}`, () => {
    const result = analyzeEvidence({
      content: scenario.content,
      type: "Message",
    });

    const names = result.indicators.map((item) => item.name);

    for (const expectedName of scenario.expected) {
      assert.ok(
        names.includes(expectedName),
        `Expected indicator "${expectedName}". Actual indicators: ${names.join(", ") || "none"}`
      );
    }
  });
}

for (const scenario of negativeCases) {
  test(`[NEGATIVE] ${scenario.name}`, () => {
    const result = analyzeEvidence({
      content: scenario.content,
      type: "Message",
    });

    assert.equal(
      result.indicators.length,
      0,
      `Expected no indicators, but found: ${result.indicators.map((item) => item.name).join(", ") || "none"}`
    );

    assert.equal(
      result.assessment.score,
      0,
      "Expected a zero indicator score for this ordinary message."
    );
  });
}

// Extraction and output integrity tests

test("[EXTRACTION] Extracts multiple distinct URLs", () => {
  const result = analyzeEvidence({
    content: "Review https://example.com and https://another-example.org before proceeding.",
  });

  assert.equal(result.extractedEvidence.urls.length, 2);
});

test("[EXTRACTION] Does not extract an email address as a URL", () => {
  const result = analyzeEvidence({
    content: "Contact accounts@example.com for assistance.",
  });

  assert.equal(result.extractedEvidence.emailAddresses.length, 1);
  assert.equal(result.extractedEvidence.urls.length, 0);
});

test("[EXTRACTION] Extracts unique email addresses", () => {
  const result = analyzeEvidence({
    content: "Contact help@example.com or help@example.com for assistance.",
  });

  assert.deepEqual(result.extractedEvidence.emailAddresses, [
    "help@example.com",
  ]);
});

test("[EXTRACTION] Removes trailing punctuation from URLs", () => {
  const result = analyzeEvidence({
    content: "Visit https://example.com/login.",
  });

  assert.deepEqual(result.extractedEvidence.urls, [
    "https://example.com/login",
  ]);
});

test("[EXTRACTION] Keeps credentials embedded in URLs intact", () => {
  const result = analyzeEvidence({
    content: "Investigate https://user:password@example.com/login",
  });

  assert.ok(
    result.indicators.some(
      (item) => item.name === "Unusual URL structure"
    )
  );
});

test("[OUTPUT] Returns all expected report sections", () => {
  const result = analyzeEvidence({
    content: "Your account requires attention.",
  });

  assert.ok(result.investigation);
  assert.ok(result.assessment);
  assert.ok(Array.isArray(result.indicators));
  assert.ok(Array.isArray(result.contextualConcerns));
  assert.ok(result.extractedEvidence);
  assert.ok(Array.isArray(result.recommendations));
  assert.ok(Array.isArray(result.limitations));
});

test("[OUTPUT] Never returns a score below zero or above 100", () => {
  const result = analyzeEvidence({
    content: Array(100).fill(
      "Urgent. Send money immediately. Keep this confidential."
    ).join(" "),
  });

  assert.ok(result.assessment.score >= 0);
  assert.ok(result.assessment.score <= 100);
});

test("[OUTPUT] Uses a supported risk level", () => {
  const result = analyzeEvidence({
    content: "Your account balance is GHS 200.",
  });

  assert.ok(["low", "medium", "high"].includes(result.assessment.level));
});

test("[OUTPUT] Does not describe the score as a fraud probability", () => {
  const result = analyzeEvidence({
    content: "Your account balance is GHS 200.",
  });

  assert.doesNotMatch(
    result.assessment.explanation,
    /probability|percent chance|likelihood of fraud/i
  );
});
