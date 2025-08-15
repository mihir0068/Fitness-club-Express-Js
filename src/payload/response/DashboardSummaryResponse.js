export class DashboardSummaryResponse {
    constructor({ totalMembers, activeMembers, inactiveMembers, totalAvailablePlans, totalRevenue, totalPending, totalExpense, totalProfit }) {
        this.totalMembers = totalMembers || undefined;
        this.activeMembers = activeMembers || undefined;
        this.inactiveMembers = inactiveMembers || undefined;
        this.totalAvailablePlans = totalAvailablePlans || undefined;
        this.totalRevenue = totalRevenue || undefined;
        this.totalPending = totalPending || undefined;
        this.totalExpense = totalExpense || undefined;
        this.totalProfit = totalProfit || undefined;
    }
}