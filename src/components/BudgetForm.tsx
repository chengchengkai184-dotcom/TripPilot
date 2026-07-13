import type { BudgetField, BudgetInput } from '../types/budget'

type BudgetFormProps = {
  input: BudgetInput
  onChange: (field: BudgetField, value: string) => void
  onBlur: (field: BudgetField) => void
  onCalculate: () => void
  onReset: () => void
  isDirty: boolean
}

const fields: Array<{
  field: BudgetField
  label: string
  helper: string
  min: string
  unit: string
  placeholder: string
}> = [
  {
    field: 'days',
    label: '旅行天数',
    helper: '包含出发和返程当天',
    min: '1',
    unit: '天',
    placeholder: '1',
  },
  {
    field: 'hotelCost',
    label: '酒店每晚费用',
    helper: '住宿晚数按旅行天数减1计算',
    min: '0',
    unit: '元',
    placeholder: '0',
  },
  {
    field: 'foodCost',
    label: '每日餐饮费用',
    helper: '包含正餐、饮料和零食',
    min: '0',
    unit: '元',
    placeholder: '0',
  },
  {
    field: 'flightCost',
    label: '往返机票费用',
    helper: '填写往返交通总费用',
    min: '0',
    unit: '元',
    placeholder: '0',
  },
  {
    field: 'otherCost',
    label: '其他费用',
    helper: '门票、当地交通、签证和购物等',
    min: '0',
    unit: '元',
    placeholder: '0',
  },
  {
    field: 'budgetLimit',
    label: '总预算上限',
    helper: '你计划为这次旅行最多花多少钱',
    min: '0',
    unit: '元',
    placeholder: '0',
  },
]

function BudgetForm({
  input,
  onChange,
  onBlur,
  onCalculate,
  onReset,
  isDirty,
}: BudgetFormProps) {
  return (
    <section className="panel">
      <div className="section-heading">
        <span>填写旅行预算</span>
        <small>金额为空时按0计算</small>
      </div>

      <div className="form-grid">
        {fields.map((item) => (
          <label className="field" key={item.field}>
            <span className="field-label">{item.label}</span>
            <span className="field-helper">{item.helper}</span>
            <div className="input-with-unit">
              <input
                type="number"
                min={item.min}
                placeholder={item.placeholder}
                value={input[item.field]}
                onChange={(event) => onChange(item.field, event.target.value)}
                onBlur={() => onBlur(item.field)}
              />
              <span>{item.unit}</span>
            </div>
          </label>
        ))}
      </div>

      <div className="action-row">
        <button className="primary-button" type="button" onClick={onCalculate}>
          更新预算结果
        </button>
        <button className="secondary-button" type="button" onClick={onReset}>
          重置预算
        </button>
      </div>

      {isDirty && <p className="dirty-hint">预算数据已修改，请更新结果</p>}
    </section>
  )
}

export default BudgetForm
