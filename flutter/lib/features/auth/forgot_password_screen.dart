import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../core/api_client.dart';
import '../../core/widgets/premium_components.dart';
import 'auth_service.dart';

class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({
    super.key,
    this.initialEmail = '',
    this.authService,
  });

  final String initialEmail;
  final AuthService? authService;

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  late final _email = TextEditingController(text: widget.initialEmail);
  final _code = TextEditingController();
  final _password = TextEditingController();
  final _confirmPassword = TextEditingController();
  late final AuthService _authService = widget.authService ?? AuthService();
  bool _codeSent = false;
  bool _loading = false;
  bool _hidePassword = true;
  bool _hideConfirmPassword = true;

  @override
  void dispose() {
    _email.dispose();
    _code.dispose();
    _password.dispose();
    _confirmPassword.dispose();
    super.dispose();
  }

  Future<void> _sendCode() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _loading = true);
    try {
      await _authService.requestPasswordReset(_email.text);
      if (!mounted) return;
      setState(() => _codeSent = true);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Si un compte compatible existe, un code vient d’être envoyé.',
          ),
        ),
      );
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(_messageFor(error))));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _resetPassword() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _loading = true);
    try {
      await _authService.resetForgottenPassword(
        email: _email.text,
        code: _code.text,
        newPassword: _password.text,
      );
      if (!mounted) return;
      setState(() => _loading = false);
      await showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (dialogContext) => AlertDialog(
          title: const Text('Mot de passe modifié'),
          content: const Text('Vous pouvez maintenant vous connecter.'),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Retour à la connexion'),
            ),
          ],
        ),
      );
      if (mounted) context.go('/login');
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(_messageFor(error))));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String _messageFor(Object error) =>
      error is AuthException ? error.message : apiError(error);

  String? _validateEmail(String? value) {
    final email = (value ?? '').trim();
    return RegExp(r'^\S+@\S+\.\S+$').hasMatch(email) ? null : 'Email invalide';
  }

  String? _validateCode(String? value) =>
      RegExp(r'^\d{6}$').hasMatch(value ?? '')
      ? null
      : 'Entrez le code à 6 chiffres';

  String? _validatePassword(String? value) {
    final password = value ?? '';
    if (password.length < 8 ||
        !RegExp(r'[a-z]').hasMatch(password) ||
        !RegExp(r'[A-Z]').hasMatch(password) ||
        !RegExp(r'\d').hasMatch(password)) {
      return '8 caractères minimum, avec majuscule, minuscule et chiffre';
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PremiumColors.background,
      body: SafeArea(
        bottom: false,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 520),
            child: Form(
              key: _formKey,
              child: CustomScrollView(
                keyboardDismissBehavior:
                    ScrollViewKeyboardDismissBehavior.onDrag,
                slivers: [
                  SliverPadding(
                    padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
                    sliver: SliverList(
                      delegate: SliverChildListDelegate([
                        Row(
                          children: [
                            IconButton(
                              onPressed: () {
                                if (context.canPop()) {
                                  context.pop();
                                } else {
                                  context.go('/login');
                                }
                              },
                              icon: const Icon(Icons.arrow_back_rounded),
                              style: IconButton.styleFrom(
                                backgroundColor: PremiumColors.surface,
                                foregroundColor: PremiumColors.primary,
                              ),
                            ),
                            const SizedBox(width: 8),
                            const Expanded(
                              child: Text(
                                'Mot de passe oublié',
                                style: TextStyle(
                                  color: PremiumColors.text,
                                  fontSize: 20,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const Padding(
                          padding: EdgeInsets.only(left: 56, top: 2),
                          child: Text(
                            'Retrouvez l’accès à votre compte en quelques étapes.',
                            style: TextStyle(
                              color: PremiumColors.muted,
                              fontSize: 13,
                            ),
                          ),
                        ),
                        const SizedBox(height: 24),
                        _RecoveryProgress(codeSent: _codeSent),
                        const SizedBox(height: 18),
                        PremiumCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                width: 52,
                                height: 52,
                                decoration: BoxDecoration(
                                  color: PremiumColors.blueTint,
                                  borderRadius: BorderRadius.circular(16),
                                ),
                                child: Icon(
                                  _codeSent
                                      ? Icons.mark_email_read_outlined
                                      : Icons.lock_reset_rounded,
                                  color: PremiumColors.primary,
                                  size: 26,
                                ),
                              ),
                              const SizedBox(height: 16),
                              Text(
                                _codeSent
                                    ? 'Créez un nouveau mot de passe'
                                    : 'Réinitialisez votre mot de passe',
                                style: const TextStyle(
                                  color: PremiumColors.text,
                                  fontSize: 18,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                _codeSent
                                    ? 'Saisissez le code reçu par e-mail, puis choisissez un mot de passe sécurisé.'
                                    : 'Saisissez l’adresse e-mail associée à votre compte. Nous vous enverrons un code de vérification.',
                                style: const TextStyle(
                                  color: PremiumColors.muted,
                                  fontSize: 13,
                                  height: 1.45,
                                ),
                              ),
                              const SizedBox(height: 20),
                              PremiumTextField(
                                fieldKey: const Key('reset-email'),
                                controller: _email,
                                label: 'Adresse e-mail',
                                icon: Icons.mail_outline_rounded,
                                hint: 'exemple@domaine.com',
                                keyboardType: TextInputType.emailAddress,
                                textInputAction: _codeSent
                                    ? TextInputAction.next
                                    : TextInputAction.done,
                                autocorrect: false,
                                enableSuggestions: false,
                                readOnly: _codeSent,
                                validator: _validateEmail,
                              ),
                              if (_codeSent) ...[
                                const SizedBox(height: 14),
                                PremiumTextField(
                                  fieldKey: const Key('reset-code'),
                                  controller: _code,
                                  label: 'Code à 6 chiffres',
                                  icon: Icons.pin_outlined,
                                  hint: '000000',
                                  keyboardType: TextInputType.number,
                                  textInputAction: TextInputAction.next,
                                  maxLength: 6,
                                  counterText: '',
                                  validator: _validateCode,
                                ),
                                const SizedBox(height: 14),
                                PremiumTextField(
                                  fieldKey: const Key('reset-new-password'),
                                  controller: _password,
                                  label: 'Nouveau mot de passe',
                                  icon: Icons.lock_outline_rounded,
                                  textInputAction: TextInputAction.next,
                                  obscureText: _hidePassword,
                                  maxLength: 72,
                                  counterText: '',
                                  suffixIcon: IconButton(
                                    tooltip: _hidePassword
                                        ? 'Afficher le mot de passe'
                                        : 'Masquer le mot de passe',
                                    onPressed: () => setState(
                                      () => _hidePassword = !_hidePassword,
                                    ),
                                    icon: Icon(
                                      _hidePassword
                                          ? Icons.visibility_off_outlined
                                          : Icons.visibility_outlined,
                                    ),
                                  ),
                                  validator: _validatePassword,
                                ),
                                const SizedBox(height: 14),
                                PremiumTextField(
                                  fieldKey: const Key('reset-confirm-password'),
                                  controller: _confirmPassword,
                                  label: 'Confirmer le mot de passe',
                                  icon: Icons.lock_outline_rounded,
                                  textInputAction: TextInputAction.done,
                                  obscureText: _hideConfirmPassword,
                                  maxLength: 72,
                                  counterText: '',
                                  suffixIcon: IconButton(
                                    tooltip: _hideConfirmPassword
                                        ? 'Afficher le mot de passe'
                                        : 'Masquer le mot de passe',
                                    onPressed: () => setState(
                                      () => _hideConfirmPassword =
                                          !_hideConfirmPassword,
                                    ),
                                    icon: Icon(
                                      _hideConfirmPassword
                                          ? Icons.visibility_off_outlined
                                          : Icons.visibility_outlined,
                                    ),
                                  ),
                                  validator: (value) => value == _password.text
                                      ? null
                                      : 'Les mots de passe ne correspondent pas',
                                ),
                              ],
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: PremiumColors.blueTint,
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Icon(
                                Icons.shield_outlined,
                                color: PremiumColors.primary,
                                size: 19,
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  _codeSent
                                      ? 'Votre code est valable pour cette demande. Ne le partagez avec personne.'
                                      : 'Pour protéger votre compte, nous ne révélons pas si une adresse est enregistrée.',
                                  style: const TextStyle(
                                    color: PremiumColors.text,
                                    fontSize: 12,
                                    height: 1.4,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ]),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Container(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
          decoration: const BoxDecoration(
            color: PremiumColors.surface,
            border: Border(top: BorderSide(color: PremiumColors.border)),
          ),
          child: ElevatedButton(
            key: const Key('reset-submit'),
            onPressed: _loading
                ? null
                : (_codeSent ? _resetPassword : _sendCode),
            style: premiumPrimaryButtonStyle(height: 56),
            child: _loading
                ? const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Colors.white,
                    ),
                  )
                : Text(
                    _codeSent ? 'Changer le mot de passe' : 'Envoyer le code',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
          ),
        ),
      ),
    );
  }
}

class _RecoveryProgress extends StatelessWidget {
  const _RecoveryProgress({required this.codeSent});

  final bool codeSent;

  @override
  Widget build(BuildContext context) {
    final currentStep = codeSent ? 1 : 0;
    return PremiumCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              _ProgressDot(label: '1', complete: codeSent, active: !codeSent),
              Expanded(
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  height: 2,
                  color: codeSent
                      ? PremiumColors.primary
                      : PremiumColors.border,
                ),
              ),
              _ProgressDot(label: '2', complete: codeSent, active: codeSent),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: Text(
                  'Vérifier l’e-mail',
                  style: TextStyle(
                    color: currentStep == 0
                        ? PremiumColors.primary
                        : PremiumColors.muted,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              Expanded(
                child: Text(
                  'Nouveau mot de passe',
                  textAlign: TextAlign.right,
                  style: TextStyle(
                    color: currentStep == 1
                        ? PremiumColors.primary
                        : PremiumColors.muted,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ProgressDot extends StatelessWidget {
  const _ProgressDot({
    required this.label,
    required this.complete,
    required this.active,
  });

  final String label;
  final bool complete;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final highlighted = active || complete;
    return AnimatedContainer(
      duration: const Duration(milliseconds: 180),
      width: 30,
      height: 30,
      decoration: BoxDecoration(
        color: highlighted ? PremiumColors.primary : PremiumColors.surface,
        shape: BoxShape.circle,
        border: Border.all(
          color: highlighted ? PremiumColors.primary : PremiumColors.border,
        ),
      ),
      child: Center(
        child: complete
            ? const Icon(Icons.check_rounded, color: Colors.white, size: 16)
            : Text(
                label,
                style: const TextStyle(
                  color: PremiumColors.muted,
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                ),
              ),
      ),
    );
  }
}
