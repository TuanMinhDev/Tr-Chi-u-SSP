"use client";

import {
  NumberInput,
  PasswordInput,
  Select,
  Textarea,
  TextInput,
  type ComboboxData,
} from "@mantine/core";
import type { ReactNode } from "react";
import { Controller, useFormContext, type ControllerRenderProps, type FieldValues } from "react-hook-form";

interface Common {
  name: string;
  label?: ReactNode;
  placeholder?: string;
  description?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  leftSection?: ReactNode;
  rightSection?: ReactNode;
}

export type FieldProps =
  | (Common & {
      type: "text" | "password";
      autoComplete?: string;
      inputMode?: "tel" | "numeric" | "text";
      transform?: (value: string) => string;
    })
  | (Common & { type: "textarea"; minRows?: number })
  | (Common & { type: "number"; min?: number; max?: number; onValueChange?: (value: number) => void })
  | (Common & { type: "money"; allowNegative?: boolean; onValueChange?: (value: number) => void })
  | (Common & {
      type: "select";
      data: ComboboxData;
      searchable?: boolean;
      clearable?: boolean;
      /** Giá trị trong form là số (vd id) — Select của Mantine chỉ dùng chuỗi */
      numeric?: boolean;
    })
  | (Common & { type: "date" });

/**
 * Ô nhập nối sẵn với react-hook-form: chỉ cần `<Field type="money" name="amount" label="Số tiền" />`
 * (bọc form trong `<FormProvider>`). Giá trị, lỗi, onBlur tự nối.
 */
export function Field(props: FieldProps) {
  const { control } = useFormContext();
  return (
    <Controller
      name={props.name}
      control={control}
      render={({ field, fieldState }) => renderInput(props, field, fieldState.error?.message)}
    />
  );
}

function renderInput(props: FieldProps, field: ControllerRenderProps<FieldValues, string>, error?: string) {
  const { type, name: _name, ...rest } = props;
  const common = {
    label: rest.label,
    placeholder: rest.placeholder,
    description: rest.description,
    disabled: rest.disabled,
    required: rest.required,
    autoFocus: rest.autoFocus,
    leftSection: rest.leftSection,
    rightSection: rest.rightSection,
    error,
    name: field.name,
    ref: field.ref,
    onBlur: field.onBlur,
  };

  switch (props.type) {
    case "text":
    case "password": {
      const Input = props.type === "password" ? PasswordInput : TextInput;
      return (
        <Input
          {...common}
          autoComplete={props.autoComplete}
          inputMode={props.inputMode}
          value={field.value ?? ""}
          onChange={(e) => field.onChange(e.currentTarget.value)}
          onBlur={(e) => {
            if (props.transform) field.onChange(props.transform(e.currentTarget.value));
            field.onBlur();
          }}
        />
      );
    }
    case "textarea":
      return (
        <Textarea
          {...common}
          autosize
          minRows={props.minRows ?? 2}
          value={field.value ?? ""}
          onChange={(e) => field.onChange(e.currentTarget.value)}
        />
      );
    case "number":
      return (
        <NumberInput
          {...common}
          min={props.min}
          max={props.max}
          allowDecimal={false}
          inputMode="numeric"
          value={field.value ?? ""}
          onChange={(v) => {
            const value = typeof v === "number" ? v : 0;
            field.onChange(value);
            props.onValueChange?.(value);
          }}
        />
      );
    case "money":
      return (
        <NumberInput
          {...common}
          allowDecimal={false}
          allowNegative={props.allowNegative ?? false}
          thousandSeparator="."
          decimalSeparator=","
          suffix=" đ"
          hideControls
          inputMode={props.allowNegative ? "text" : "numeric"}
          classNames={{ input: "tabular-nums" }}
          value={field.value ?? ""}
          onChange={(v) => {
            const value = typeof v === "number" ? v : 0;
            field.onChange(value);
            props.onValueChange?.(value);
          }}
        />
      );
    case "select":
      return (
        <Select
          {...common}
          data={props.data}
          searchable={props.searchable}
          clearable={props.clearable}
          nothingFoundMessage="Không tìm thấy"
          allowDeselect={false}
          // "" = chưa chọn (không hiện nút xoá "×" khi ô còn trống)
          value={field.value === null || field.value === undefined || field.value === "" ? null : String(field.value)}
          onChange={(v) => field.onChange(props.numeric ? (v ? Number(v) : null) : v)}
        />
      );
    case "date":
      return (
        <TextInput {...common} type="date" value={field.value ?? ""} onChange={(e) => field.onChange(e.currentTarget.value)} />
      );
  }
}
