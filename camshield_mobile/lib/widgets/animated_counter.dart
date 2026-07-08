import 'package:flutter/material.dart';

/// Counts up from 0 to [value] once when built/changed.
class AnimatedCounter extends StatelessWidget {
  final int value;
  final TextStyle? style;
  const AnimatedCounter(this.value, {this.style, super.key});

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: value.toDouble()),
      duration: const Duration(milliseconds: 700),
      curve: Curves.easeOutCubic,
      builder: (_, v, __) => Text('${v.round()}', style: style),
    );
  }
}
