/*
  Warnings:

  - Added the required column `receivedDate` to the `PaymentReceivedSummary` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."PaymentReceivedSummary" ADD COLUMN     "receivedDate" TIMESTAMP(3) NOT NULL;
