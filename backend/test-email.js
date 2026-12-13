#!/usr/bin/env node
/**
 * LocalFix Email Diagnostic & Verification Script
 *
 * Usage:
 *   node test-email.js [recipient@example.com]
 *
 * Tests:
 * 1. Checks backend/.env configuration.
 * 2. Validates SMTP connection and authentication with Google / SMTP host.
 * 3. Sends a real test verification email if a recipient address is provided.
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const { sendOtpEmail, verifyEmailConfig, getSmtpConfig } = require('./utils/emailService');

async function main() {
  console.log('\n======================================================');
  console.log('       LocalFix Email Delivery Diagnostic Tool        ');
  console.log('======================================================\n');

  const { user, host, port, secure, isGmail } = getSmtpConfig();
  const hasBrevo = Boolean((process.env.BREVO_API_KEY || '').trim());
  const hasResend = Boolean((process.env.RESEND_API_KEY || '').trim());

  console.log('🔍 Checking Environment Configuration:');
  console.log(`   - Brevo HTTPS API: ${hasBrevo ? '✅ SET (Primary on Cloud/Render)' : '⚪ Not set'}`);
  console.log(`   - Resend API:      ${hasResend ? '✅ SET' : '⚪ Not set'}`);
  console.log(`   - SMTP User:       ${user ? user : '❌ NOT CONFIGURED'}`);
  console.log(`   - SMTP Password:   ${process.env.SMTP_APP_PASSWORD || process.env.SMTP_PASS ? '✅ SET (Hidden for security)' : '❌ NOT CONFIGURED'}`);
  console.log(`   - SMTP Host:       ${host || (isGmail ? 'smtp.gmail.com' : 'Default')}`);
  console.log(`   - SMTP Port:       ${port}`);
  console.log(`   - SSL/Secure:      ${secure ? 'Yes (465)' : 'No/TLS (587)'}`);
  console.log(`   - Email From:      ${process.env.EMAIL_FROM || (user ? `LocalFix <${user}>` : 'Not set')}`);

  if (!hasBrevo && !hasResend && (!user || (!process.env.SMTP_APP_PASSWORD && !process.env.SMTP_PASS))) {
    console.error('\n❌ Email credentials are not configured in backend/.env.');
    console.error('\n📝 Required Setup Steps:');
    console.error('   1. Set BREVO_API_KEY=<your-brevo-api-v3-key> (Recommended for Render/Cloud HTTPS Port 443)');
    console.error('   2. Set EMAIL_FROM=LocalFix <fixxlocal@gmail.com>');
    console.error('\nThen re-run: node test-email.js recipient@example.com\n');
    process.exit(1);
  }

  console.log('\n🔌 Testing Email Provider Connection...');
  const verifyResult = await verifyEmailConfig();
  if (!verifyResult.ok) {
    console.error(`❌ Provider Check Failed (${verifyResult.provider || 'unknown'}): ${verifyResult.error}`);
    process.exit(1);
  }

  console.log(`✅ Email Provider Connection & Authentication Successful (${verifyResult.provider})!\n`);

  const recipient = process.argv[2];
  if (!recipient) {
    console.log('ℹ️  No recipient address provided.');
    console.log('   To send a live test OTP email, run:');
    console.log('   node test-email.js your-personal-email@example.com\n');
    process.exit(0);
  }

  console.log(`📨 Sending live branded test OTP to: ${recipient}...`);
  const testOtp = String(Math.floor(100000 + Math.random() * 900000));

  try {
    const result = await sendOtpEmail({
      email: recipient,
      otp: testOtp,
      name: 'LocalFix Admin',
      expiryMinutes: 5,
      purpose: 'login',
    });

    console.log('\n🎉 SUCCESS! Test verification email delivered to SMTP server.');
    console.log(`   - Provider:   ${result.provider}`);
    console.log(`   - Message ID: ${result.messageId || result.id}`);
    console.log(`   - Recipient:  ${recipient}`);
    console.log('\nPlease check your inbox (and spam/promotions folder) now.\n');
  } catch (err) {
    console.error(`\n❌ Failed to send email: ${err.message}\n`);
    process.exit(1);
  }
}

main();
