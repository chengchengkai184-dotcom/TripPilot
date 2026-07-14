import type { BudgetField, BudgetInput } from '../types/budget'

type BudgetFormProps = {
  input: BudgetInput
  onChange: (field: BudgetField, value: string) => void
  onBlur: (field: BudgetField) => void
  onCalculate: () => void
  onReset: () => void
  isDirty: boolean
}

const travelFields: FieldConfig[] = [
  {
    field: 'days',
    label: '旅行天数',
    helper: '包含出发和返程当天',
    min: '1',
    unit: '天',
    placeholder: '1',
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

const primaryFields: FieldConfig[] = [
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
]

const supplementalFields: FieldConfig[] = [
  {
    field: 'localTransportCost',
    label: '当地交通费用',
    helper: '地铁、公交、打车、租车和城市间短途交通',
    min: '0',
    unit: '元',
    placeholder: '0',
  },
  {
    field: 'activityCost',
    label: '门票与活动费用',
    helper: '景点门票、演出、体验项目和一日游',
    min: '0',
    unit: '元',
    placeholder: '0',
  },
  {
    field: 'visaInsuranceCost',
    label: '签证与保险费用',
    helper: '签证、旅行保险和相关手续费用',
    min: '0',
    unit: '元',
    placeholder: '0',
  },
  {
    field: 'shoppingReserveCost',
    label: '购物及备用费用',
    helper: '购物、纪念品以及紧急备用资金',
    min: '0',
    unit: '元',
    placeholder: '0',
  },
]

type FieldConfig = {
  field: BudgetField
  label: string
  helper: string
  min: string
  unit: string
  placeholder: string
}

function renderFields(
  fields: FieldConfig[],
  input: BudgetInput,
  onChange: (field: BudgetField, value: string) => void,
  onBlur: (field: BudgetField) => void,
) {
  return fields.map((item) => (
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
  ))
}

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

      <div className="form-grid form-grid-two">
        {renderFields(travelFields, input, onChange, onBlur)}
      </div>

      <div className="form-section-title">主要费用</div>
      <div className="form-grid form-grid-two">
        {renderFields(primaryFields, input, onChange, onBlur)}
      </div>

      <div className="form-section-title">补充费用</div>
      <div className="form-grid form-grid-two">
        {renderFields(supplementalFields, input, onChange, onBlur)}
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
