-- CreateEnum
CREATE TYPE "public"."ExpenseType" AS ENUM ('SALARY', 'MAINTENANCE', 'RENT', 'UTILITIES', 'EQUIPMENT', 'MARKETING', 'MISC');

-- CreateTable
CREATE TABLE "public"."Users" (
    "id" SERIAL NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "mobileNo" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "pin" TEXT
);

-- CreateTable
CREATE TABLE "public"."Otp" (
    "id" SERIAL NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mobileNo" TEXT NOT NULL,
    "otp" TEXT NOT NULL,
    "noOfTry" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "public"."Sessions" (
    "id" SERIAL NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "token" TEXT NOT NULL,
    "userId" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "public"."Gym" (
    "id" SERIAL NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "Gym_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Plan" (
    "id" SERIAL NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "duration" INTEGER NOT NULL,
    "validFrom" TIMESTAMP(3) NOT NULL,
    "validTill" TIMESTAMP(3) NOT NULL,
    "gymId" INTEGER NOT NULL,

    CONSTRAINT "Plan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Member" (
    "id" SERIAL NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "mobileNo" TEXT NOT NULL,
    "isDeleted" BOOLEAN NOT NULL,
    "joinDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateOfbirth" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL,
    "planId" INTEGER NOT NULL,
    "gymId" INTEGER NOT NULL,

    CONSTRAINT "Member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MemberPlans" (
    "id" SERIAL NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "planStatus" TEXT NOT NULL,
    "memberId" INTEGER NOT NULL,
    "gymId" INTEGER NOT NULL,
    "planId" INTEGER NOT NULL,

    CONSTRAINT "MemberPlans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PaymentDetails" (
    "id" SERIAL NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "amountPaid" DOUBLE PRECISION NOT NULL,
    "originalAmount" DOUBLE PRECISION NOT NULL,
    "discountAmount" DOUBLE PRECISION NOT NULL,
    "discountPercentage" INTEGER NOT NULL,
    "finalAmount" DOUBLE PRECISION NOT NULL,
    "paymentStatus" TEXT NOT NULL,
    "pendingAmount" DOUBLE PRECISION NOT NULL,
    "memberPlanId" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "public"."PaymentReceivedSummary" (
    "id" SERIAL NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nextPaymentDate" TIMESTAMP(3),
    "paymentMethod" TEXT NOT NULL,
    "receivedAmount" DOUBLE PRECISION NOT NULL,
    "paymentDetailId" INTEGER NOT NULL,
    "paymentReceivedById" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "public"."GeneralExpenses" (
    "id" SERIAL NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expenseAmount" DOUBLE PRECISION NOT NULL,
    "expenseDesc" TEXT NOT NULL,
    "expenseDate" TIMESTAMP(3) NOT NULL,
    "gymId" INTEGER NOT NULL,
    "expenseType" "public"."ExpenseType" NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Users_id_key" ON "public"."Users"("id");

-- CreateIndex
CREATE UNIQUE INDEX "Otp_id_key" ON "public"."Otp"("id");

-- CreateIndex
CREATE UNIQUE INDEX "Sessions_id_key" ON "public"."Sessions"("id");

-- CreateIndex
CREATE UNIQUE INDEX "Gym_id_key" ON "public"."Gym"("id");

-- CreateIndex
CREATE UNIQUE INDEX "Plan_id_key" ON "public"."Plan"("id");

-- CreateIndex
CREATE UNIQUE INDEX "Member_id_key" ON "public"."Member"("id");

-- CreateIndex
CREATE UNIQUE INDEX "Member_email_key" ON "public"."Member"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Member_mobileNo_key" ON "public"."Member"("mobileNo");

-- CreateIndex
CREATE UNIQUE INDEX "MemberPlans_id_key" ON "public"."MemberPlans"("id");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentDetails_id_key" ON "public"."PaymentDetails"("id");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentReceivedSummary_id_key" ON "public"."PaymentReceivedSummary"("id");

-- CreateIndex
CREATE UNIQUE INDEX "GeneralExpenses_id_key" ON "public"."GeneralExpenses"("id");

-- AddForeignKey
ALTER TABLE "public"."Sessions" ADD CONSTRAINT "Sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Gym" ADD CONSTRAINT "Gym_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Plan" ADD CONSTRAINT "Plan_gymId_fkey" FOREIGN KEY ("gymId") REFERENCES "public"."Gym"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Member" ADD CONSTRAINT "Member_gymId_fkey" FOREIGN KEY ("gymId") REFERENCES "public"."Gym"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Member" ADD CONSTRAINT "Member_planId_fkey" FOREIGN KEY ("planId") REFERENCES "public"."Plan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."MemberPlans" ADD CONSTRAINT "MemberPlans_gymId_fkey" FOREIGN KEY ("gymId") REFERENCES "public"."Gym"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."MemberPlans" ADD CONSTRAINT "MemberPlans_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "public"."Member"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."MemberPlans" ADD CONSTRAINT "MemberPlans_planId_fkey" FOREIGN KEY ("planId") REFERENCES "public"."Plan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PaymentDetails" ADD CONSTRAINT "PaymentDetails_memberPlanId_fkey" FOREIGN KEY ("memberPlanId") REFERENCES "public"."MemberPlans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PaymentReceivedSummary" ADD CONSTRAINT "PaymentReceivedSummary_paymentDetailId_fkey" FOREIGN KEY ("paymentDetailId") REFERENCES "public"."PaymentDetails"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PaymentReceivedSummary" ADD CONSTRAINT "PaymentReceivedSummary_paymentReceivedById_fkey" FOREIGN KEY ("paymentReceivedById") REFERENCES "public"."Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."GeneralExpenses" ADD CONSTRAINT "GeneralExpenses_gymId_fkey" FOREIGN KEY ("gymId") REFERENCES "public"."Gym"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
