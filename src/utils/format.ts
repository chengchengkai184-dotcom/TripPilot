export function formatMoney(value: number) {
  return value.toLocaleString('zh-CN', {
    maximumFractionDigits: 2,
  })
}

export function formatCurrency(value: number) {
  return `¥${formatMoney(value)}`
}

export function formatPercentage(value: number) {
  return value === 0 ? '0%' : `${value.toFixed(1)}%`
}
