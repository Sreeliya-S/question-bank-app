-- CreateTable
CREATE TABLE `QuestionDraft` (
    `id` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(191) NOT NULL,
    `topic` VARCHAR(191) NOT NULL,
    `syllabus` VARCHAR(191) NULL,
    `type` ENUM('MCQ', 'Descriptive') NOT NULL,
    `marks` INTEGER NULL,
    `bloom` ENUM('Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create') NOT NULL,
    `difficulty` ENUM('Easy', 'Medium', 'Hard') NOT NULL,
    `answersRequired` BOOLEAN NOT NULL,
    `options` JSON NULL,
    `answer` VARCHAR(191) NULL,
    `tags` JSON NULL,
    `questionText` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Question` (
    `id` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(191) NOT NULL,
    `topic` VARCHAR(191) NOT NULL,
    `syllabus` VARCHAR(191) NULL,
    `type` ENUM('MCQ', 'Descriptive') NOT NULL,
    `marks` INTEGER NULL,
    `bloom` ENUM('Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create') NOT NULL,
    `difficulty` ENUM('Easy', 'Medium', 'Hard') NOT NULL,
    `answersRequired` BOOLEAN NOT NULL,
    `options` JSON NULL,
    `answer` VARCHAR(191) NULL,
    `tags` JSON NULL,
    `questionText` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PaperTemplate` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PaperSection` (
    `id` VARCHAR(191) NOT NULL,
    `templateId` VARCHAR(191) NOT NULL,
    `header` VARCHAR(191) NOT NULL,
    `answerAny` INTEGER NOT NULL,
    `totalQuestions` INTEGER NOT NULL,
    `marksPerQuestion` INTEGER NOT NULL,
    `criteria` JSON NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PaperVariant` (
    `id` VARCHAR(191) NOT NULL,
    `templateId` VARCHAR(191) NOT NULL,
    `variantNumber` INTEGER NOT NULL,
    `questionIds` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PaperSection` ADD CONSTRAINT `PaperSection_templateId_fkey` FOREIGN KEY (`templateId`) REFERENCES `PaperTemplate`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PaperVariant` ADD CONSTRAINT `PaperVariant_templateId_fkey` FOREIGN KEY (`templateId`) REFERENCES `PaperTemplate`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
