-- CreateEnum
CREATE TYPE "product_care_type" AS ENUM ('Cleansing', 'Moisturizing', 'Acne care', 'Eye care', 'Anti age care');

-- AlterTable
ALTER TABLE "product" ADD COLUMN     "product_care_type" "product_care_type";
