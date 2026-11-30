-- Key AI có thể của Gemini hoặc OpenRouter (dự phòng khi Gemini hết lượt)
ALTER TABLE `AiKey` ADD COLUMN `provider` ENUM('GEMINI', 'OPENROUTER') NOT NULL DEFAULT 'GEMINI';
