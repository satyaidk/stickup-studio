import {useEditor} from '../editor'
import type {Scope} from '../scope'

export function ScopePicker({value, onChange}: {value: Scope, onChange: (scope: Scope) => void}) {
  const {editable, selectedIds, selectedIndex} = useEditor()
  return <label className="scope">Apply to
    <select value={value} onChange={event => onChange(event.target.value as Scope)}>
      <option value="one">Current sticker · {selectedIndex + 1}</option>
      <option value="selection">Selection · {selectedIds.length}</option>
      <option value="all">All editable · {editable.length}</option>
    </select>
  </label>
}
