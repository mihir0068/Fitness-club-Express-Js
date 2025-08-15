const dashboardResponseDto = (data) => {
    return {
        totalMembers: data.totalMembers || 0,
        activeMembers: data.activeMembers || 0,
        inactiveMembers: data.inactiveMembers || 0,
        totalAvailablePlans: data.totalAvilablePlans || 0,
        totalRevenue: data.totalRevenue || 0,
        totalPending: data.totalPending || 0,
        totalExpense: data.totalExpense || 0,
        totalProfit: data.totalProfit || 0,
        memberList: data.memberList?.map(member => ({
            id: member.id,
            firstName: member.firstName,
            lastName: member.lastName,
            email: member.email,
            mobileNo: member.mobileNo,
            isDeleted: member.isDeleted,
            joinDate: member.joinDate,
            dateOfBirth: member.dateOfbirth,
            status: member.status,
            planId: member.planId,
            gymId: member.gymId,
            memberPlans: member.memberPlans?.map(plan => ({
                id: plan.id,
                startDate: plan.startDate,
                endDate: plan.endDate,
                planStatus: plan.planStatus,
                memberId: plan.memberId,
                gymId: plan.gymId,
                planId: plan.planId
            })) || []
        })) || []
    };
};