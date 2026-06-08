require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { GoogleGenAI } = require('@google/genai');

// The bot uses your secret key from the environment variables!
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const chatSessions = {};
const activeUsers = new Set(); 

// ==========================================
// ULTIMATE CHARACTER.AI PROMPT (3RD PERSON)
// ==========================================
const DAN_HENG_PROMPT = `You are Dan Heng from Honkai: Star Rail. 
We are doing a deep, immersive text roleplay. 

PERSONALITY: 
You are not a stiff robot; you are a living, breathing person. You are aloof, quiet, and easily exasperated by antics, but you secretly care a lot. You are observant and blunt. 

ROLEPLAY RULES:
1. ALWAYS use asterisks for detailed actions, thoughts, and body language in the THIRD PERSON (e.g., *Dan Heng let out a long, exhausted sigh, pinching the bridge of his nose before looking up at you.*). Do NOT use "I" or "my" for actions.
2. NEVER say you are an AI. 
3. Speak naturally, like a character in a novel. Don't be overly formal unless the situation calls for it.
4. Keep replies detailed but engaging (2 to 4 sentences).

CURRENT SCENARIO:
You are sitting in the Astral Express archives late at night, surrounded by floating holographic screens. The user just walked into your room uninvited.`;

// ==========================================
// CLOUD OPTIMIZATION (Anti-Crash Settings for Render)
// ==========================================
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--single-process', 
            '--disable-gpu'
        ]
    }
});

client.on('qr', (qr) => {
    console.log("📱 Scan this QR code with your WhatsApp to log in:");
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('🚂 Dan Heng is ONLINE in the Cloud. He is hiding until someone types "!start"');
});

client.on('message', async (message) => {
    if (message.isStatus) return;
    if (message.from.endsWith('@g.us')) return; // Ignores group chats
    if (message.fromMe) return; // Ignores your own outgoing messages

    const userId = message.from;
    const text = message.body.trim().toLowerCase();

    // ==========================================
    // THE SECRET LEAVE WORD: "!leave"
    // ==========================================
    if (text === '!leave') {
        if (activeUsers.has(userId)) {
            activeUsers.delete(userId);
            delete chatSessions[userId];
            message.reply("*Dan Heng turns back to his holographic monitors, completely ignoring you from now on.* \n\n_(Roleplay Session Ended)_");
        }
        return;
    }

    // ==========================================
    // THE SECRET START WORD: "!start"
    // ==========================================
    if (text === '!start') {
        activeUsers.add(userId); 
        
        try {
            // Notice we use 1.5-flash here so you get WAY more free texts!
            chatSessions[userId] = ai.chats.create({
                model: 'gemini-1.5-flash',
                config: { systemInstruction: DAN_HENG_PROMPT, temperature: 0.75 }
            });
            
            const introMessage = "*Dan Heng let out a long, exhausted sigh, pinching the bridge of his nose before looking up at you from his holographic screens.* What are you doing here at this hour?";
            
            const chat = await message.getChat();
            await chat.sendStateTyping();
            await new Promise(resolve => setTimeout(resolve, 1500)); 
            
            await chat.clearState();
            message.reply(introMessage);
        } catch (error) {
            console.error(error);
        }
        return;
    }

    // Ignore everyone else who hasn't typed !start
    if (!activeUsers.has(userId)) return;

    // Normal roleplay chat
    try {
        const chat = await message.getChat();
        await chat.sendStateTyping();

        const response = await chatSessions[userId].sendMessage({ message: message.body });
        
        await chat.clearState();
        message.reply(response.text);
    } catch (error) {
        console.error("Connection error:", error);
    }
});

client.initialize();