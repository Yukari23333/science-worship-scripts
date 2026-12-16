// Index IF: stateless turn operations. The caller owns validation and persistence.
export function applyTurnOperations(stat, { knownEvents, chapterMeta }) {
  const operations = Array.isArray(stat.本轮操作) ? stat.本轮操作 : [];
  const lines = stat.篇章管理.篇章;
  const report = { applied: 0, rejected: [] };
  const reject = (op, reason) => report.rejected.push({ op, reason });
  const ensure = (k, name) => lines[k] ??= {
    名称: chapterMeta[k]?.name ?? name, 状态: '暂停', 进展: '',
    参与: '未参与', 已完成: []
  };
  for (const op of operations) {
    if (op.类型 === '归档人物' || op.类型 === '恢复人物') {
      const from = op.类型 === '归档人物' ? stat.人物 : stat.人物归档;
      const to = op.类型 === '归档人物' ? stat.人物归档 : stat.人物;
      const k = op.姓名;
      if (!k || !Object.hasOwn(from, k) || Object.hasOwn(to, k)) {
        reject(op, '人物不存在或目标已有记录'); continue;
      }
      Object.defineProperty(to, k, { value: from[k], writable: true, enumerable: true, configurable: true });
      delete from[k]; report.applied++; continue;
    }
    if (op.类型 === '更新篇章') {
      const k = op.篇章;
      const canon = Object.hasOwn(chapterMeta, k);
      if (!/^[A-Z]{3}$/.test(k) || (!canon && !Object.hasOwn(lines, k) && !op.名称?.trim())) {
        reject(op, '原创篇章须有唯一三字母代码和名称'); continue;
      }
      const line = ensure(k, op.名称);
      if (!canon && op.名称?.trim()) line.名称 = op.名称.trim();
      if (!canon && ['进行中','暂停','已结束','已中止'].includes(op.状态)) line.状态 = op.状态;
      if (typeof op.进展 === 'string') line.进展 = op.进展;
      if (['直接','间接','未参与'].includes(op.参与)) line.参与 = op.参与;
      if (op.中止 === true) line.状态 = '已中止';
      if (op.中止 === false && line.状态 === '已中止') line.状态 = '暂停';
      if (op.焦点 === true && line.状态 !== '已中止') stat.篇章管理.焦点篇章 = k;
      report.applied++; continue;
    }
    if (!['完成','排除','恢复'].includes(op.类型) || !knownEvents.has(op.事件)) {
      reject(op, '未知操作或事件'); continue;
    }
    const id = op.事件, k = id.split('-')[0];
    if (id === 'ACF-621009-A' && op.类型 !== '完成') {
      reject(op, '固定前史不可改写'); continue;
    }
    if (op.类型 === '恢复' && !Object.hasOwn(lines, k)) {
      report.applied++; continue;
    }
    const line = ensure(k);
    const done = new Set(line.已完成 ?? []), excluded = new Set(line.排除 ?? []);
    if (op.类型 === '完成') { excluded.delete(id); done.add(id); }
    if (op.类型 === '排除') {
      if (done.has(id)) { reject(op, '不能排除已确认完成的事实'); continue; }
      excluded.add(id);
    }
    if (op.类型 === '恢复') excluded.delete(id);
    line.已完成 = [...done];
    if (excluded.size) line.排除 = [...excluded]; else delete line.排除;
    report.applied++;
  }
  stat.本轮操作 = [];
  return report;
}
