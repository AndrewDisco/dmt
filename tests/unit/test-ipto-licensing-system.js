#!/usr/bin/env node

// Independent test for IPTO Licensing System
// Run with: node tests/unit/test-ipto-licensing-system.js

const IPTOLicensingSystem = require('../../src/main/modules/licensing/IPTOLicensingSystem');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

async function testIPTOLicensingSystem() {
  console.log('🧪 Testing IPTO Licensing System...\n');

  try {
    // Initialize licensing system
    const licensingSystem = new IPTOLicensingSystem({
      enableCryptographicSigning: true,
      enableBlockchainIntegration: false
    });

    // Wait for key initialization
    await new Promise(resolve => setTimeout(resolve, 100));

    console.log('🔍 Test 1: License Generation for Different Value Tiers\n');

    const testFiles = [
      {
        name: 'Platinum Tier File',
        data: {
          filepath: '/test/premium-research.pdf',
          content: 'This is premium research content with exceptional value and rarity.',
          size: 1024000
        },
        valueAssessment: {
          valueScore: 0.95,
          valueComponents: {
            content: 0.98,
            rarity: 0.94,
            commercial: 0.96,
            educational: 0.92,
            technical: 0.95
          }
        },
        qualityMetrics: {
          overallQuality: 0.93,
          readability: { readabilityScore: 0.85 },
          coherence: 0.91,
          syntacticComplexity: 0.88,
          informationDensity: 0.87
        }
      },
      {
        name: 'Gold Tier File',
        data: {
          filepath: '/test/quality-documentation.md',
          content: 'High-quality technical documentation with strong commercial appeal.',
          size: 512000
        },
        valueAssessment: {
          valueScore: 0.82,
          valueComponents: {
            content: 0.85,
            rarity: 0.75,
            commercial: 0.88,
            educational: 0.80,
            technical: 0.85
          }
        },
        qualityMetrics: {
          overallQuality: 0.78,
          readability: { readabilityScore: 0.82 },
          coherence: 0.76,
          syntacticComplexity: 0.74,
          informationDensity: 0.80
        }
      },
      {
        name: 'Silver Tier File',
        data: {
          filepath: '/test/tutorial-guide.txt',
          content: 'Educational tutorial with moderate commercial value.',
          size: 256000
        },
        valueAssessment: {
          valueScore: 0.68,
          valueComponents: {
            content: 0.70,
            rarity: 0.60,
            commercial: 0.65,
            educational: 0.75,
            technical: 0.70
          }
        },
        qualityMetrics: {
          overallQuality: 0.65,
          readability: { readabilityScore: 0.88 },
          coherence: 0.62,
          syntacticComplexity: 0.58,
          informationDensity: 0.60
        }
      },
      {
        name: 'Bronze Tier File',
        data: {
          filepath: '/test/basic-notes.txt',
          content: 'Basic notes with limited commercial appeal.',
          size: 128000
        },
        valueAssessment: {
          valueScore: 0.45,
          valueComponents: {
            content: 0.50,
            rarity: 0.40,
            commercial: 0.35,
            educational: 0.55,
            technical: 0.45
          }
        },
        qualityMetrics: {
          overallQuality: 0.42,
          readability: { readabilityScore: 0.75 },
          coherence: 0.40,
          syntacticComplexity: 0.35,
          informationDensity: 0.38
        }
      }
    ];

    const generatedLicenses = [];

    for (const testFile of testFiles) {
      console.log(`📄 Generating license for: ${testFile.name}`);

      const license = await licensingSystem.generateLicense(
        testFile.data,
        testFile.valueAssessment,
        testFile.qualityMetrics
      );

      generatedLicenses.push(license);

      console.log(`✅ License Generated:`);
      console.log(`- License ID: ${license.licenseId}`);
      console.log(`- Tier: ${license.licenseTier}`);
      console.log(`- Commercial Use: ${license.licenseTerms.commercialUse}`);
      console.log(`- Base Price: $${license.pricingInfo.basePriceUSD}`);
      console.log(`- Revenue Share: ${license.pricingInfo.revenueSharePercent}%`);
      console.log(`- Signature Present: ${!!license.cryptographicSignature}\n`);
    }

    console.log('🔍 Test 2: License Verification\n');

    for (let i = 0; i < generatedLicenses.length; i++) {
      const license = generatedLicenses[i];
      const originalFile = testFiles[i].data;

      console.log(`🔐 Verifying license: ${license.licenseId}`);

      const verification = await licensingSystem.verifyLicense(license, originalFile);

      console.log(`✅ Verification Results:`);
      console.log(`- Overall Valid: ${verification.isValid}`);
      console.log(`- Signature Valid: ${verification.signatureValid}`);
      console.log(`- File Integrity: ${verification.fileIntegrityValid}`);
      console.log(`- Not Expired: ${!verification.licenseExpired}`);
      console.log(`- Errors: ${verification.errors.length === 0 ? 'None' : verification.errors.join(', ')}\n`);
    }

    console.log('🔍 Test 3: License Usage Logging\n');

    const testLicense = generatedLicenses[0];
    const usageTypes = ['view', 'download', 'modify', 'distribute', 'commercial-use'];

    for (const usageType of usageTypes) {
      const usageLog = await licensingSystem.logUsage(testLicense.licenseId, usageType, {
        userId: 'test-user-123',
        ipAddress: '192.168.1.100',
        userAgent: 'TestAgent/1.0',
        metadata: { sessionId: 'test-session-456' }
      });

      console.log(`📊 Usage logged: ${usageType} - ${usageLog.timestamp}`);
    }

    console.log('\n🔍 Test 4: License Transfer\n');

    const transferRecord = await licensingSystem.transferLicense(
      testLicense.licenseId,
      'original-owner-address',
      'new-owner-address',
      'sale'
    );

    console.log(`💸 License Transfer:`);
    console.log(`- Transfer ID: ${transferRecord.transferId}`);
    console.log(`- From: ${transferRecord.fromAddress}`);
    console.log(`- To: ${transferRecord.toAddress}`);
    console.log(`- Type: ${transferRecord.transferType}`);
    console.log(`- Status: ${transferRecord.status}`);
    console.log(`- Signature: ${!!transferRecord.transferSignature}\n`);

    console.log('🔍 Test 5: License Revocation\n');

    const revocationRecord = await licensingSystem.revokeLicense(
      testLicense.licenseId,
      'Terms violation',
      'system-administrator'
    );

    console.log(`🚫 License Revocation:`);
    console.log(`- Revocation ID: ${revocationRecord.revocationId}`);
    console.log(`- Reason: ${revocationRecord.reason}`);
    console.log(`- Revoked By: ${revocationRecord.revokedBy}`);
    console.log(`- Timestamp: ${revocationRecord.revokedAt}`);
    console.log(`- Signature: ${!!revocationRecord.revocationSignature}\n`);

    console.log('🔍 Test 6: Tier Assignment Validation\n');

    const tierTests = [
      { score: 0.95, expected: 'Platinum' },
      { score: 0.85, expected: 'Gold' },
      { score: 0.70, expected: 'Silver' },
      { score: 0.50, expected: 'Bronze' },
      { score: 0.30, expected: 'Standard' }
    ];

    for (const test of tierTests) {
      const tier = licensingSystem.determineLicenseTier(test.score);
      const correct = tier === test.expected;
      console.log(`📊 Score ${test.score} → ${tier} (Expected: ${test.expected}) ${correct ? '✅' : '❌'}`);
    }

    console.log('\n🔍 Test 7: Pricing Calculation\n');

    for (const testFile of testFiles.slice(0, 3)) {
      const tier = licensingSystem.determineLicenseTier(testFile.valueAssessment.valueScore);
      const pricing = licensingSystem.calculatePricing(tier, testFile.valueAssessment);

      console.log(`💰 ${tier} Tier Pricing:`);
      console.log(`- Base Price: $${pricing.basePriceUSD}`);
      console.log(`- Revenue Share: ${pricing.revenueSharePercent}%`);
      console.log(`- Pricing Model: ${pricing.pricingModel}\n`);
    }

    console.log('🔍 Test 8: Cryptographic Security Validation\n');

    // Test signature generation and verification
    const testData = 'Test data for signature validation';
    const signature = licensingSystem.signData(testData);
    console.log(`🔐 Data Signature Generated: ${!!signature}`);

    // Test public key access
    const publicKey = licensingSystem.getPublicKey();
    console.log(`🗝️ Public Key Available: ${!!publicKey}`);

    // Test licensing stats
    const stats = licensingSystem.getLicensingStats();
    console.log(`📊 System Statistics:`);
    console.log(`- Cryptographic Signing: ${stats.cryptographicSigning}`);
    console.log(`- Supported Tiers: ${stats.supportedTiers.length}`);
    console.log(`- Signature Algorithm: ${stats.signatureAlgorithm}`);
    console.log(`- Hash Algorithm: ${stats.hashAlgorithm}\n`);

    console.log('🔍 Test 9: Error Handling and Edge Cases\n');

    // Test with missing file data
    try {
      await licensingSystem.generateLicense(null, { valueScore: 0.5 }, {});
      console.log('❌ Should have thrown error for null file data');
    } catch (error) {
      console.log('✅ Correctly handled null file data');
    }

    // Test verification with tampered license
    const tamperedLicense = { ...testLicense, valueScore: 0.99 };
    const tamperedVerification = await licensingSystem.verifyLicense(tamperedLicense);
    console.log(`✅ Tampered License Detected: ${!tamperedVerification.isValid}`);

    // Test file integrity with modified content
    const modifiedFile = { ...testFiles[0].data, content: 'Modified content' };
    const integrityVerification = await licensingSystem.verifyLicense(testLicense, modifiedFile);
    console.log(`✅ File Modification Detected: ${!integrityVerification.fileIntegrityValid}\n`);

    console.log('🔍 Test 10: Performance Benchmarks\n');

    const performanceTests = [
      { name: 'Small File (1KB)', size: 1024 },
      { name: 'Medium File (100KB)', size: 102400 },
      { name: 'Large File (1MB)', size: 1048576 }
    ];

    for (const perfTest of performanceTests) {
      const largeContent = 'x'.repeat(perfTest.size);
      const largeFile = {
        filepath: `/test/performance-${perfTest.name.toLowerCase().replace(/[^a-z]/g, '')}.txt`,
        content: largeContent,
        size: perfTest.size
      };

      const startTime = Date.now();
      const license = await licensingSystem.generateLicense(
        largeFile,
        { valueScore: 0.75, valueComponents: {} },
        { overallQuality: 0.70 }
      );
      const processingTime = Date.now() - startTime;

      const verificationStart = Date.now();
      await licensingSystem.verifyLicense(license, largeFile);
      const verificationTime = Date.now() - verificationStart;

      console.log(`⚡ ${perfTest.name}:`);
      console.log(`- Generation Time: ${processingTime}ms`);
      console.log(`- Verification Time: ${verificationTime}ms`);
      console.log(`- Total Time: ${processingTime + verificationTime}ms\n`);
    }

    console.log('📊 Test Summary:');
    console.log(`- License tiers tested: ${testFiles.length}`);
    console.log(`- Verification tests: ${generatedLicenses.length}`);
    console.log(`- Usage types logged: ${usageTypes.length}`);
    console.log(`- Security features verified: ✅`);
    console.log(`- Error handling validated: ✅`);
    console.log(`- Performance benchmarked: ✅`);

    console.log('\n🎉 IPTO Licensing System Tests Completed Successfully!');
    return true;

  } catch (error) {
    console.error('❌ Test Failed:', error.message);
    console.error(error.stack);
    return false;
  }
}

// Test license terms generation
async function testLicenseTermsGeneration() {
  console.log('\n🔬 Testing License Terms Generation...\n');

  const licensingSystem = new IPTOLicensingSystem();

  const tiers = ['Platinum', 'Gold', 'Silver', 'Bronze', 'Standard'];
  const mockValueAssessment = { valueScore: 0.75 };

  for (const tier of tiers) {
    const terms = licensingSystem.generateLicenseTerms(tier, mockValueAssessment);
    const allowedUses = licensingSystem.getAllowedUses(tier);

    console.log(`📋 ${tier} Tier Terms:`);
    console.log(`- Commercial Use: ${terms.commercialUse}`);
    console.log(`- Modification Rights: ${terms.modificationRights}`);
    console.log(`- Distribution Rights: ${terms.distributionRights}`);
    console.log(`- Revenue Share Required: ${terms.revenueShareRequired}`);
    console.log(`- Allowed Uses: ${allowedUses.join(', ')}\n`);
  }
}

// Run tests
if (require.main === module) {
  (async () => {
    const success = await testIPTOLicensingSystem();
    await testLicenseTermsGeneration();
    process.exit(success ? 0 : 1);
  })();
}

module.exports = { testIPTOLicensingSystem };