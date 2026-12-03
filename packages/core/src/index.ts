import { badgeContract } from './specs/badge.js';
import { calendarContract } from './specs/calendar.js';
import { checkboxContract } from './specs/checkbox.js';
import { comboboxContract } from './specs/combobox.js';
import { datePickerContract } from './specs/date-picker.js';
import { dialogContract } from './specs/dialog.js';
import { iconContract } from './specs/icon.js';
import { iconButtonContract } from './specs/icon-button.js';
import { listboxContract } from './specs/listbox.js';
import { menuContract } from './specs/menu.js';
import { paginationContract } from './specs/pagination.js';
import { popoverContract } from './specs/popover.js';
import { radioGroupContract } from './specs/radio-group.js';
import { selectContract } from './specs/select.js';
import { switchContract } from './specs/switch.js';
import { textFieldContract } from './specs/text-field.js';
import { textareaContract } from './specs/textarea.js';

export {
  buildOrder,
  type CatalogEntry,
  type ComponentCategory,
  type ComponentStatus,
  catalog,
  catalogEntry,
} from './catalog.js';
export {
  type ActiveProp,
  activeProps,
  type ControlValue,
  type ControlValues,
  comboboxItemExamples,
  comboboxValueExamples,
  generateComposedSnippets,
  generateSnippets,
  listboxItemExamples,
  listboxValueExamples,
  menuItemExamples,
  pascalCase,
  radioGroupOptionsExamples,
  radioGroupValueExamples,
  type SnippetChild,
  type SnippetTarget,
  selectItemExamples,
  selectValueExamples,
  snippetTargets,
  supportsTarget,
  toAttribute,
} from './codegen.js';
export {
  type ComponentContract,
  type ContractProps,
  defaults,
  defineContract,
  type EventSpec,
  eventNames,
  type KeyboardSpec,
  type Platform,
  type PropSpec,
  platforms,
  propNames,
  type StateSpec,
  supports,
} from './contract.js';
export {
  addCalendarDays,
  addCalendarMonths,
  type CalendarLocaleInfo,
  type CalendarWeekdayName,
  canNavigateCalendarMonth,
  compareCalendarDates,
  type DatePickerDateFormat,
  type DatePickerInputParseResult,
  formatCalendarDate,
  formatCalendarMonth,
  formatDatePickerValue,
  getCalendarLocaleInfo,
  getCalendarMonth,
  getCalendarMonthDates,
  getCalendarToday,
  getCalendarTodayLabel,
  getCalendarWeekdayNames,
  isCalendarDateSelectable,
  parseCalendarDate,
  parseDatePickerInput,
  tryAddCalendarDays,
  tryAddCalendarMonths,
  validateCalendarBounds,
} from './headless/calendar.js';
export {
  getComboboxMatches,
  validateComboboxInputValue,
  validateComboboxValue,
} from './headless/combobox.js';
export {
  findListboxMatch,
  getListboxInitialActive,
  getListboxOptions,
  getListboxSelection,
  moveListboxActive,
  validateListboxSize,
  validateListboxValues,
} from './headless/listbox.js';
export {
  findMenuMatch,
  getMenuInitialActive,
  getMenuItemIndices,
  moveMenuActive,
  validateMenuItems,
} from './headless/menu.js';
export {
  effectivePaginationPage,
  getPaginationView,
  type PaginationItem,
  paginationItems,
  validatePaginationNumber,
} from './headless/pagination.js';
export {
  getPressableState,
  type PressableInput,
  type PressableState,
} from './headless/pressable.js';
export {
  getRadioGroupInitialActive,
  moveRadioGroupActive,
  validateRadioGroupOptions,
  validateRadioGroupValue,
} from './headless/radio-group.js';
export { validateSelectValue } from './headless/select.js';
export { validateSize } from './headless/size.js';
export {
  getTextFieldState,
  type TextFieldState,
  type TextFieldStateInput,
} from './headless/text-field.js';
export {
  componentReference,
  contractMarkdown,
  eventsMarkdown,
  propsMarkdown,
  propType,
  snippetsMarkdown,
  snippetTitles,
} from './markdown.js';
export {
  aiRules,
  DOCS_URL,
  isStack,
  type SetupGuide,
  type SetupStep,
  type Stack,
  setupGuide,
  setupMarkdown,
  stacks,
} from './setup.js';
export { type ButtonPressDetail, buttonContract, type PressSource } from './specs/button.js';
export {
  type ButtonAction,
  type ButtonScenario,
  buttonScenarios,
  buttonScenariosFor,
} from './specs/button.scenarios.js';

import { buttonContract } from './specs/button.js';

/** Every component contract, keyed by name. Used by docs, AI references and drift tests. */
export const contracts = {
  button: buttonContract,
  icon: iconContract,
  'text-field': textFieldContract,
  'icon-button': iconButtonContract,
  popover: popoverContract,
  listbox: listboxContract,
  checkbox: checkboxContract,
  switch: switchContract,
  badge: badgeContract,
  calendar: calendarContract,
  textarea: textareaContract,
  'radio-group': radioGroupContract,
  select: selectContract,
  pagination: paginationContract,
  dialog: dialogContract,
  combobox: comboboxContract,
  menu: menuContract,
  'date-picker': datePickerContract,
} as const;
export { badgeContract } from './specs/badge.js';
export {
  type BadgeScenario,
  badgeScenarios,
  badgeScenariosFor,
} from './specs/badge.scenarios.js';
export { type CalendarChangeDetail, calendarContract } from './specs/calendar.js';
export {
  type CalendarAction,
  type CalendarKey,
  type CalendarScenario,
  calendarScenarios,
  calendarScenariosFor,
} from './specs/calendar.scenarios.js';
export {
  type CheckboxCheckedChangeDetail,
  checkboxContract,
} from './specs/checkbox.js';
export {
  type CheckboxAction,
  type CheckboxScenario,
  checkboxScenarios,
  checkboxScenariosFor,
} from './specs/checkbox.scenarios.js';
export {
  type ComboboxInputValueChangeDetail,
  type ComboboxItems,
  type ComboboxOption,
  type ComboboxReferences,
  type ComboboxValue,
  type ComboboxValueChangeDetail,
  comboboxContract,
} from './specs/combobox.js';
export {
  type ComboboxAction,
  type ComboboxScenario,
  comboboxScenarioItems,
  comboboxScenarios,
  comboboxScenariosFor,
} from './specs/combobox.scenarios.js';
export {
  type DatePickerChangeDetail,
  datePickerContract,
} from './specs/date-picker.js';
export {
  type DatePickerAction,
  type DatePickerScenario,
  datePickerScenarios,
  datePickerScenariosFor,
} from './specs/date-picker.scenarios.js';
export {
  type DialogCloseReason,
  type DialogHandle,
  type DialogOpenChangeDetail,
  type DialogReferences,
  type DialogSize,
  dialogContract,
} from './specs/dialog.js';
export {
  type DialogAction,
  type DialogLayoutScenario,
  type DialogScenario,
  dialogLayoutScenarios,
  dialogScenarios,
  dialogScenariosFor,
} from './specs/dialog.scenarios.js';
export { iconContract } from './specs/icon.js';
export {
  type IconScenario,
  iconScenarios,
  iconScenariosFor,
} from './specs/icon.scenarios.js';
export {
  type IconButtonPressDetail,
  type IconButtonPressedChangeDetail,
  iconButtonContract,
} from './specs/icon-button.js';
export {
  type IconButtonAction,
  type IconButtonScenario,
  iconButtonScenarios,
  iconButtonScenariosFor,
} from './specs/icon-button.scenarios.js';
export {
  type ListboxGroup,
  type ListboxItem,
  type ListboxOption,
  type ListboxSelectionChangeDetail,
  type ListboxSelectionMode,
  listboxContract,
} from './specs/listbox.js';
export {
  type ListboxAction,
  type ListboxScenario,
  listboxScenarioItems,
  listboxScenarios,
  listboxScenariosFor,
} from './specs/listbox.scenarios.js';
export {
  type MenuActionItem,
  type MenuItem,
  type MenuItemActivateDetail,
  type MenuItems,
  type MenuLinkItem,
  type MenuOpenChangeDetail,
  type MenuReferences,
  type MenuSeparatorItem,
  menuContract,
} from './specs/menu.js';
export {
  type MenuAction,
  type MenuActivationExpectation,
  type MenuChangeExpectation,
  type MenuScenario,
  menuScenarioItems,
  menuScenarios,
  menuScenariosFor,
} from './specs/menu.scenarios.js';
export { type PaginationChangeDetail, paginationContract } from './specs/pagination.js';
export {
  type PaginationScenario,
  paginationScenarios,
  paginationScenariosFor,
} from './specs/pagination.scenarios.js';
export {
  type PopoverAlign,
  type PopoverCloseReason,
  type PopoverHandle,
  type PopoverOpenChangeDetail,
  type PopoverSide,
  popoverContract,
} from './specs/popover.js';
export {
  type PopoverAction,
  type PopoverChangeExpectation,
  type PopoverScenario,
  popoverScenarios,
  popoverScenariosFor,
} from './specs/popover.scenarios.js';
export {
  type RadioGroupChangeDetail,
  type RadioGroupOption,
  type RadioGroupOptions,
  type RadioGroupReferences,
  type RadioGroupValue,
  radioGroupContract,
} from './specs/radio-group.js';
export {
  type RadioGroupAction,
  type RadioGroupScenario,
  radioGroupScenarioOptions,
  radioGroupScenarios,
  radioGroupScenariosFor,
} from './specs/radio-group.scenarios.js';
export {
  type SelectChangeDetail,
  type SelectItems,
  type SelectOption,
  type SelectReferences,
  type SelectValue,
  selectContract,
} from './specs/select.js';
export {
  type SelectAction,
  type SelectScenario,
  selectScenarioItems,
  selectScenarios,
  selectScenariosFor,
} from './specs/select.scenarios.js';
export {
  type SwitchCheckedChangeDetail,
  switchContract,
} from './specs/switch.js';
export {
  type SwitchAction,
  type SwitchScenario,
  switchScenarios,
  switchScenariosFor,
} from './specs/switch.scenarios.js';
export {
  type TextFieldChangeDetail,
  type TextFieldSubmitDetail,
  textFieldContract,
} from './specs/text-field.js';
export {
  type TextFieldAction,
  type TextFieldScenario,
  textFieldScenarios,
  textFieldScenariosFor,
} from './specs/text-field.scenarios.js';
export { type TextareaChangeDetail, textareaContract } from './specs/textarea.js';
export {
  type TextareaAction,
  type TextareaScenario,
  textareaScenarios,
  textareaScenariosFor,
} from './specs/textarea.scenarios.js';
