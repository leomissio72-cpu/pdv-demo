export function creditQuote(base, count, percent) {
  if (!Number.isInteger(count) || count < 1 || count > 12) throw Error('Escolha entre 1 e 12 parcelas.');
  if (!Number.isFinite(percent) || percent < 0 || percent >= 100) throw Error('Informe uma taxa entre 0 e 99,99%.');
  const points = Math.round(percent * 100);
  const total = Math.round(base * 10000 / (10000 - points));
  const low = Math.floor(total / count), extra = total % count;
  const amounts = Array.from({length:count}, (_,i) => low + Number(i < extra));
  return {count, percent, fee:total-base, total, amounts};
}

export function installmentText(amounts, format) {
  const groups = new Map();
  for (const amount of amounts) groups.set(amount,(groups.get(amount)||0)+1);
  return [...groups].map(([amount,n]) => n+' × '+format(amount)).join(' + ');
}
