import db from '../server/config/database.js';

async function enableChatbot() {
    try {
        // Get current config
        const { rows } = await db.query(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );

        if (rows.length === 0) {
            console.log('❌ No chatbot_config found in database');
            console.log('ℹ️  Please configure the chatbot via the admin dashboard first');
            process.exit(1);
        }

        const currentConfig = JSON.parse(rows[0].setting_value);
        console.log('📋 Current config:');
        console.log('   - Enabled:', currentConfig.enabled);
        console.log('   - Has API Key:', !!currentConfig.openaiApiKey);
        console.log('   - Model:', currentConfig.model || 'gpt-4o-mini');

        if (currentConfig.openaiApiKey) {
            const masked =
                currentConfig.openaiApiKey.substring(0, 7) +
                '...' +
                currentConfig.openaiApiKey.slice(-4);
            console.log('   - API Key:', masked);
        }

        if (currentConfig.enabled) {
            console.log('✅ Chatbot is already enabled!');
            process.exit(0);
        }

        // Enable it
        currentConfig.enabled = true;

        await db.query(
            "UPDATE site_settings SET setting_value = $1, updated_at = CURRENT_TIMESTAMP WHERE setting_key = 'chatbot_config'",
            [JSON.stringify(currentConfig)]
        );

        console.log('\n✅ Chatbot enabled successfully!');
        console.log('🌐 The chatbot widget should now be active on your website');
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        process.exit(0);
    }
}

enableChatbot();
