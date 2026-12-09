import { useState, useRef, useEffect } from "react";

/**
 * Reusable SelectDropdown Component
 * Renders a custom accessible dropdown menu matching Figma specifications:
 * white bordered menu card, horizontal row dividers, light-blue hover state,
 * and solid blue (#0B84CF) active selection highlight.
 *
 * @param {Object} props
 * @param {string} props.id - Unique button/field identifier
 * @param {string} [props.label] - Visible German label text
 * @param {string|number} [props.value] - Currently selected option value
 * @param {Function} [props.onChange] - Change handler receiving a synthetic { target: { value } } event
 * @param {Function} [props.onClear] - Optional clear callback showing an inline "✕" button when filled
 * @param {Array<{value: string|number, label: string}>} [props.options] - Dropdown items
 * @param {string} [props.placeholder] - Placeholder text shown when value is empty
 * @param {boolean} [props.required] - Marks field as mandatory with red asterisk
 */
export default function SelectDropdown({
  id,
  label,
  value = "",
  onChange,
  onClear,
  options = [],
  placeholder = "Bitte wählen",
  required = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value);
  const showClearButton =
    typeof onClear === "function" && value !== "" && value !== null;

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleSelect(optionValue) {
    setIsOpen(false);
    if (typeof onChange === "function") {
      onChange({ target: { value: optionValue } });
    }
  }

  return (
    <div ref={containerRef} className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={id} className="text-xl font-medium text-black">
          {label}
          {required && (
            <span
              className="text-[#B71D1D] font-bold ml-0.5"
              aria-hidden="true"
            >
              *
            </span>
          )}
        </label>
      )}

      <div className="relative">
        {/* Trigger Button matching InputField height (3.125rem) and borders */}
        <button
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className={`h-[3.125rem] w-full flex items-center justify-between rounded-md border bg-white px-3.5 py-2 pr-10 text-left text-xl transition-colors cursor-pointer focus:outline-none ${
            isOpen
              ? "border-[#0B84CF] ring-2 ring-[#0B84CF]/25"
              : "border-gray-500 focus:border-[#0B84CF] focus:ring-2 focus:ring-[#0B84CF]/25"
          } ${selectedOption ? "text-black" : "text-[#B8BBBD]"}`}
        >
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </button>

        {/* Clear ("✕") or Chevron Icon */}
        {showClearButton ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
              onClear();
            }}
            aria-label={`${label || "Auswahl"} zurücksetzen`}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-black hover:text-gray-600 p-1 cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-5 h-5"
            >
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        ) : (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-black"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className={`w-6 h-6 transition-transform duration-150 ${
                isOpen ? "rotate-180" : ""
              }`}
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </span>
        )}

        {/* Custom Floating Dropdown Menu List (Figma Style) */}
        {isOpen && (
          <ul
            role="listbox"
            aria-label={label || placeholder}
            className="absolute left-0 top-full mt-1.5 z-40 w-full max-h-64 overflow-y-auto rounded-md border border-gray-300 bg-white shadow-lg divide-y divide-gray-200"
          >
            {options.length === 0 ? (
              <li className="px-4 py-3 text-base text-gray-500">
                Keine Optionen verfügbar
              </li>
            ) : (
              options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.value)}
                    className={`px-4 py-3 text-xl cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#0B84CF] text-white font-medium"
                        : "text-black bg-white hover:bg-[#EBF5FC]"
                    }`}
                  >
                    {opt.label}
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
