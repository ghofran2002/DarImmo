import 'package:flutter/material.dart';

class PremiumColors {
  static const primary = Color(0xFF203F91);
  static const orange = Color(0xFFC34B16);
  static const background = Color(0xFFF7F8FC);
  static const surface = Colors.white;
  static const text = Color(0xFF17233A);
  static const muted = Color(0xFF667085);
  static const border = Color(0xFFE6EAF1);
  static const blueTint = Color(0xFFF1F5FC);
}

class PremiumCard extends StatelessWidget {
  const PremiumCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(20),
  });

  final Widget child;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: PremiumColors.surface,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: PremiumColors.border),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0B15264B),
            blurRadius: 22,
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: child,
    );
  }
}

class PremiumTextField extends StatelessWidget {
  const PremiumTextField({
    super.key,
    this.fieldKey,
    required this.controller,
    required this.label,
    required this.icon,
    this.hint,
    this.keyboardType,
    this.textCapitalization = TextCapitalization.none,
    this.textInputAction,
    this.minLines = 1,
    this.maxLines = 1,
    this.readOnly = false,
    this.focusNode,
    this.obscureText = false,
    this.maxLength,
    this.counterText,
    this.autocorrect = true,
    this.enableSuggestions = true,
    this.suffixIcon,
    this.validator,
    this.onChanged,
    this.onFieldSubmitted,
  });

  final Key? fieldKey;
  final TextEditingController controller;
  final String label;
  final IconData icon;
  final String? hint;
  final TextInputType? keyboardType;
  final TextCapitalization textCapitalization;
  final TextInputAction? textInputAction;
  final int minLines;
  final int maxLines;
  final bool readOnly;
  final FocusNode? focusNode;
  final bool obscureText;
  final int? maxLength;
  final String? counterText;
  final bool autocorrect;
  final bool enableSuggestions;
  final Widget? suffixIcon;
  final String? Function(String?)? validator;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onFieldSubmitted;

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      key: fieldKey,
      controller: controller,
      keyboardType: keyboardType,
      textCapitalization: textCapitalization,
      textInputAction: textInputAction,
      minLines: minLines,
      maxLines: maxLines,
      readOnly: readOnly,
      focusNode: focusNode,
      obscureText: obscureText,
      maxLength: maxLength,
      autocorrect: autocorrect,
      enableSuggestions: enableSuggestions,
      validator: validator,
      onChanged: onChanged,
      onFieldSubmitted: onFieldSubmitted,
      style: const TextStyle(
        color: PremiumColors.text,
        fontSize: 14,
        fontWeight: FontWeight.w500,
      ),
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        counterText: counterText,
        prefixIcon: Icon(icon, color: PremiumColors.muted, size: 20),
        suffixIcon: suffixIcon,
        filled: true,
        fillColor: PremiumColors.surface,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 17,
        ),
        labelStyle: const TextStyle(
          color: PremiumColors.muted,
          fontWeight: FontWeight.w500,
        ),
        hintStyle: const TextStyle(color: PremiumColors.muted, fontSize: 13),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: PremiumColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: PremiumColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(
            color: PremiumColors.primary,
            width: 1.5,
          ),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: Color(0xFFDC2626)),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: Color(0xFFDC2626), width: 1.5),
        ),
      ),
    );
  }
}

ButtonStyle premiumPrimaryButtonStyle({double height = 56}) {
  return ElevatedButton.styleFrom(
    minimumSize: Size.fromHeight(height),
    backgroundColor: PremiumColors.primary,
    foregroundColor: Colors.white,
    elevation: 1,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
    textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
  );
}

ButtonStyle premiumOutlinedButtonStyle({double height = 54}) {
  return OutlinedButton.styleFrom(
    minimumSize: Size.fromHeight(height),
    foregroundColor: PremiumColors.primary,
    side: const BorderSide(color: PremiumColors.border),
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
    textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
  );
}
