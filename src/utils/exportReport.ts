import type { AIAdvisoryReport, DatasetProfile } from '../../shared/types';

export function buildMarkdownReport(
  profile: DatasetProfile,
  advisory: AIAdvisoryReport | null,
): string {
  const lines: string[] = [];

  lines.push(`# StrataML Executive Data Science Report: ${profile.fileName}`);
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push('');

  lines.push('## 1. Structural Dataset Profile');
  lines.push(`- **Source**: ${profile.sourceLabel}`);
  lines.push(`- **Total Rows**: ${profile.rowCount.toLocaleString()}`);
  lines.push(`- **Total Columns**: ${profile.columnCount}`);
  lines.push(`- **Duplicate Rows**: ${profile.duplicateRowCount.toLocaleString()}`);
  lines.push(`- **Overall Completeness**: ${profile.overallCompletenessPct}%`);
  lines.push('');

  lines.push('### Column Schema & Quality Summary');
  lines.push('| Column | Inferred Type | Missing | Unique | Summary Statistics |');
  lines.push('| :--- | :--- | ---: | ---: | :--- |');

  for (const col of profile.columns) {
    let summary = '—';
    if (col.numericStats) {
      summary = `Min ${col.numericStats.min} · Max ${col.numericStats.max} · Mean ${col.numericStats.mean.toFixed(2)}`;
    } else if (col.dateStats) {
      summary = `${col.dateStats.minDate} to ${col.dateStats.maxDate} (${col.dateStats.spanDays}d)`;
    } else if (col.topValues && col.topValues.length > 0) {
      summary = col.topValues.map((t) => `${t.value} (${t.pct}%)`).join(', ');
    }
    lines.push(
      `| ${col.name} | ${col.inferredType} | ${col.missingCount} (${col.missingPct}%) | ${col.uniqueCount} | ${summary} |`,
    );
  }
  lines.push('');

  if (!advisory) {
    lines.push('_AI Advisory recommendations have not been generated yet._');
    return lines.join('\n');
  }

  lines.push('## 2. Executive Assessment');
  lines.push(`- **Inferred Domain**: ${advisory.datasetOverview.inferredDomain}`);
  lines.push(`- **Data Readiness**: ${advisory.datasetOverview.dataReadinessLevel}`);
  lines.push(`- **Summary**: ${advisory.datasetOverview.executiveSummary}`);
  lines.push(`- **Readiness Rationale**: ${advisory.datasetOverview.readinessRationale}`);
  lines.push('');

  lines.push('## 3. Data Quality & Preprocessing Plan');
  lines.push('### Missing Value Strategies');
  for (const item of advisory.preprocessingPlan.missingValueStrategies) {
    lines.push(`- **${item.column}** (${item.missingPct} missing): ${item.strategy} — ${item.rationale}`);
  }
  lines.push('');
  lines.push('### Outlier Handling');
  for (const item of advisory.preprocessingPlan.outlierHandling) {
    lines.push(`- **${item.column}**: ${item.method} — ${item.rationale}`);
  }
  lines.push('');
  lines.push('### Categorical Encoding');
  for (const item of advisory.preprocessingPlan.encodingMethods) {
    lines.push(`- **${item.columns.join(', ')}**: ${item.method} — ${item.rationale}`);
  }
  lines.push('');
  lines.push('### Scaling & Normalization');
  lines.push(
    `- **Needed**: ${advisory.preprocessingPlan.scalingAndNormalization.needed ? 'Yes' : 'Optional'} (${advisory.preprocessingPlan.scalingAndNormalization.recommendedMethod})`,
  );
  lines.push(
    `- **Target Columns**: ${advisory.preprocessingPlan.scalingAndNormalization.targetColumns.join(', ') || 'None'}`,
  );
  lines.push(`- **Rationale**: ${advisory.preprocessingPlan.scalingAndNormalization.rationale}`);
  lines.push('');
  lines.push('### Feature Engineering Ideas');
  for (const idea of advisory.preprocessingPlan.featureEngineeringIdeas) {
    lines.push(`- **${idea.featureName}**: \`${idea.formulaOrLogic}\` — ${idea.expectedValue}`);
  }
  lines.push('');

  lines.push('## 4. Analytical Objectives & Ranked ML Recommendations');
  for (const obj of advisory.analyticalObjectives) {
    lines.push(`### ${obj.title} (${obj.problemType})`);
    lines.push(`- **Target Variable**: \`${obj.targetVariable}\``);
    lines.push(
      `- **Predictors**: ${obj.predictorVariables.map((p) => `\`${p.column}\``).join(', ')}`,
    );
    if (obj.excludedColumns.length > 0) {
      lines.push(
        `- **Excluded Columns**: ${obj.excludedColumns.map((e) => `\`${e.column}\` (${e.reason})`).join('; ')}`,
      );
    }
    lines.push(`- **Evaluation Metrics**: ${obj.evaluationMetrics.join(', ')}`);
    lines.push('');
    lines.push('#### Ranked Algorithms');
    for (const algo of obj.rankedAlgorithms) {
      const badge = algo.isTopPick || algo.rank === 1 ? ' [BEST-SUITED #1]' : '';
      lines.push(`**#${algo.rank} ${algo.algorithmName}${badge}** (Interpretability: ${algo.interpretabilityLevel})`);
      lines.push(`- *Fit*: ${algo.fitSummary}`);
      lines.push(`- *Justification*: ${algo.technicalJustification}`);
      lines.push(`- *Key Hyperparameters*: ${algo.hyperparameterFocus.join(', ')}`);
      lines.push('');
    }
  }

  lines.push('## 5. Statistical & Diagnostic Techniques');
  for (const tech of advisory.statisticalTechniques) {
    lines.push(`- **${tech.techniqueName}** (${tech.category}) — Columns: ${tech.applicableColumns.join(', ')}`);
    lines.push(`  ${tech.purposeAndInterpretation}`);
  }
  lines.push('');

  lines.push('## 6. Business Applications, KPIs & Risk Limitations');
  lines.push('### Business Use Cases & Expected Outcomes');
  for (const app of advisory.businessImpactAndRisks.businessApplications) {
    lines.push(`- **${app.objectiveTitle}**: ${app.useCase}`);
    lines.push(`  - *Decisions Supported*: ${app.strategicDecisions.join('; ')}`);
    lines.push(`  - *Target KPIs*: ${app.targetKPIs.join('; ')}`);
  }
  lines.push('');
  lines.push('### Key Assumptions, Limitations & Mitigations');
  for (const risk of advisory.businessImpactAndRisks.assumptionsAndLimitations) {
    lines.push(`- **${risk.title}** (${risk.category}): ${risk.description}`);
    lines.push(`  - *Mitigation*: ${risk.mitigation}`);
  }

  return lines.join('\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
