export interface SampleDatasetSpec {
  id: string;
  title: string;
  fileName: string;
  domain: string;
  description: string;
  buildRows: () => Record<string, string | number | boolean | null>[];
}

// Deterministic pseudo-random generator for consistent sample datasets
function createSeededRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildCustomerChurnRows() {
  const rng = createSeededRng(4201);
  const contracts = ['Month-to-Month', 'One Year', 'Two Year'];
  const paymentMethods = ['Electronic Check', 'Credit Card', 'Bank Transfer', 'Mailed Check'];
  const tiers = ['Starter', 'Growth', 'Enterprise'];
  const rows: Record<string, string | number | boolean | null>[] = [];

  for (let i = 1; i <= 148; i++) {
    const contractIdx = rng() < 0.52 ? 0 : rng() < 0.78 ? 1 : 2;
    const contractType = contracts[contractIdx];
    const tenure =
      contractIdx === 0
        ? Math.max(1, Math.round(rng() * 28))
        : Math.max(6, Math.round(12 + rng() * 60));
    const tier = tiers[rng() < 0.45 ? 0 : rng() < 0.8 ? 1 : 2];
    const baseCharge = tier === 'Starter' ? 39 : tier === 'Growth' ? 79 : 149;
    const monthlyCharges = Number((baseCharge + (rng() - 0.3) * 28).toFixed(2));
    const totalCharges =
      rng() < 0.045 ? null : Number((monthlyCharges * tenure * (0.94 + rng() * 0.12)).toFixed(2));
    const supportTickets =
      contractIdx === 0 && rng() < 0.45
        ? Math.round(2 + rng() * 5)
        : Math.round(rng() * 3);
    const usageScore =
      rng() < 0.03 ? null : Math.min(100, Math.max(8, Math.round(45 + tenure * 0.5 + (rng() - 0.5) * 40)));
    const autopay = rng() > 0.38;
    const paymentMethod = paymentMethods[Math.floor(rng() * paymentMethods.length)];

    const signupDate = new Date(Date.UTC(2026, 11, 1) - tenure * 30 * 86400000)
      .toISOString()
      .split('T')[0];

    // Realistic churn probability driven by contract, tenure, tickets, usage
    const churnScore =
      (contractIdx === 0 ? 0.35 : -0.15) +
      (tenure < 12 ? 0.25 : -0.15) +
      supportTickets * 0.09 +
      ((usageScore ?? 50) < 35 ? 0.22 : -0.1) +
      (autopay ? -0.12 : 0.1);
    const churned = rng() < Math.min(0.92, Math.max(0.05, 0.22 + churnScore)) ? 'Yes' : 'No';

    rows.push({
      customer_id: `CUST-${String(10000 + i)}`,
      signup_date: signupDate,
      plan_tier: tier,
      contract_type: contractType,
      tenure_months: tenure,
      monthly_charges: monthlyCharges,
      total_charges: totalCharges,
      support_tickets_90d: supportTickets,
      product_usage_score: usageScore,
      payment_method: rng() < 0.025 ? null : paymentMethod,
      autopay_enabled: autopay,
      churned,
    });
  }

  // Add 2 realistic duplicate records to exercise duplicate detection
  rows.push({ ...rows[12] });
  rows.push({ ...rows[44] });
  return rows;
}

function buildRetailSalesRows() {
  const rng = createSeededRng(7813);
  const stores = ['STR-NYC-01', 'STR-CHI-04', 'STR-AUS-02', 'STR-SEA-07', 'STR-BOS-03'];
  const regions = ['Northeast', 'Midwest', 'South', 'West', 'Northeast'];
  const categories = ['Apparel', 'Home & Kitchen', 'Electronics', 'Beauty', 'Sports'];
  const basePrices: Record<string, number> = {
    Apparel: 48,
    'Home & Kitchen': 64,
    Electronics: 185,
    Beauty: 36,
    Sports: 72,
  };

  const rows: Record<string, string | number | boolean | null>[] = [];
  const startDate = Date.UTC(2025, 0, 5);

  for (let i = 0; i < 150; i++) {
    const storeIdx = i % stores.length;
    const cat = categories[Math.floor(rng() * categories.length)];
    const dayOffset = Math.floor(i * 2.2);
    const dateObj = new Date(startDate + dayOffset * 86400000);
    const month = dateObj.getUTCMonth();
    const isHolidayWeek = month === 10 || month === 11 || rng() < 0.08;
    const promoActive = rng() < 0.34;
    const discountPct = promoActive ? [10, 15, 20, 25][Math.floor(rng() * 4)] : 0;
    const unitPrice = Number((basePrices[cat] * (0.85 + rng() * 0.35)).toFixed(2));
    const footTraffic =
      rng() < 0.04
        ? null
        : Math.round((isHolidayWeek ? 820 : 480) + rng() * 340 + (promoActive ? 110 : 0));

    const demandMultiplier =
      (isHolidayWeek ? 1.45 : 1.0) * (promoActive ? 1.28 : 1.0) * (cat === 'Electronics' ? 0.65 : 1.1);
    const unitsSold = Math.max(
      4,
      Math.round((18 + ((footTraffic ?? 520) / 35)) * demandMultiplier * (0.75 + rng() * 0.5)),
    );
    const revenue = Number((unitsSold * unitPrice * (1 - discountPct / 100)).toFixed(2));

    rows.push({
      sale_date: dateObj.toISOString().split('T')[0],
      store_id: stores[storeIdx],
      region: regions[storeIdx],
      product_category: cat,
      unit_price: unitPrice,
      discount_pct: discountPct,
      promo_active: promoActive,
      is_holiday_week: isHolidayWeek,
      store_foot_traffic: footTraffic,
      inventory_stock_on_hand: rng() < 0.03 ? null : Math.round(unitsSold * (1.6 + rng() * 2.5)),
      units_sold: unitsSold,
      net_revenue: revenue,
    });
  }

  return rows;
}

function buildLoanDefaultRows() {
  const rng = createSeededRng(9127);
  const homeTypes = ['RENT', 'MORTGAGE', 'OWN'];
  const purposes = ['debt_consolidation', 'home_improvement', 'small_business', 'auto', 'medical'];
  const rows: Record<string, string | number | boolean | null>[] = [];

  for (let i = 1; i <= 149; i++) {
    const age = Math.round(23 + rng() * 41);
    const empYears = rng() < 0.05 ? null : Number((rng() * Math.min(25, age - 19)).toFixed(1));
    const annualIncome = Math.round(32000 + Math.pow(rng(), 1.4) * 165000);
    const creditScore = Math.round(540 + rng() * 290);
    const loanAmount = Math.round((4000 + rng() * 38000) / 250) * 250;
    const dtiRatio =
      rng() < 0.035 ? null : Number((6 + rng() * 32 + (creditScore < 640 ? 6 : 0)).toFixed(2));
    const interestRate = Number(
      Math.max(5.5, Math.min(26.5, 24 - (creditScore - 540) * 0.055 + (rng() - 0.5) * 2.4)).toFixed(2),
    );
    const delinquencies = creditScore < 630 && rng() < 0.45 ? Math.ceil(rng() * 3) : rng() < 0.12 ? 1 : 0;
    const homeOwnership = homeTypes[rng() < 0.44 ? 0 : rng() < 0.85 ? 1 : 2];
    const purpose = purposes[Math.floor(rng() * purposes.length)];

    const riskScore =
      (creditScore < 630 ? 0.35 : -0.18) +
      ((dtiRatio ?? 20) > 28 ? 0.22 : -0.08) +
      delinquencies * 0.14 +
      (loanAmount / annualIncome > 0.45 ? 0.18 : -0.06) +
      (purpose === 'small_business' ? 0.12 : 0);

    const defaulted = rng() < Math.min(0.88, Math.max(0.04, 0.18 + riskScore)) ? 1 : 0;

    rows.push({
      loan_id: `LN-${String(50000 + i)}`,
      application_date: new Date(Date.UTC(2025, 2, 1) + i * 2 * 86400000)
        .toISOString()
        .split('T')[0],
      applicant_age: age,
      annual_income: annualIncome,
      employment_years: empYears,
      credit_score: creditScore,
      loan_amount: loanAmount,
      interest_rate_pct: interestRate,
      dti_ratio: dtiRatio,
      home_ownership: homeOwnership,
      loan_purpose: purpose,
      delinquencies_2yr: delinquencies,
      default_status: defaulted,
    });
  }

  // 1 duplicate row
  rows.push({ ...rows[20] });
  return rows;
}

export const SAMPLE_DATASETS: SampleDatasetSpec[] = [
  {
    id: 'customer-churn',
    title: 'SaaS Customer Churn',
    fileName: 'saas_customer_churn.csv',
    domain: 'B2B Subscription Analytics',
    description:
      '150 subscriber accounts with contract terms, tenure, monthly charges, support volume, usage scores, and churn outcome.',
    buildRows: buildCustomerChurnRows,
  },
  {
    id: 'retail-sales',
    title: 'Retail Sales Forecasting',
    fileName: 'retail_store_sales.csv',
    domain: 'Omnichannel Retail Operations',
    description:
      '150 store-day transactions spanning 5 stores, product categories, promotional discounts, foot traffic, and net revenue.',
    buildRows: buildRetailSalesRows,
  },
  {
    id: 'loan-default',
    title: 'Loan Default Risk',
    fileName: 'consumer_loan_risk.csv',
    domain: 'Credit Underwriting & Risk',
    description:
      '150 consumer credit applications with income, DTI ratio, FICO score, delinquency history, interest rate, and default flag.',
    buildRows: buildLoanDefaultRows,
  },
];
