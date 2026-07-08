import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../theme.dart';

/// Animated circular gauge showing a fraud probability, coloured by risk.
/// Dependency-free (CustomPainter), animates from 0 to the value on build.
class RiskRing extends StatelessWidget {
  final double probability; // 0..1
  final String riskLevel;
  final double size;
  const RiskRing({
    required this.probability,
    required this.riskLevel,
    this.size = 150,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    final color = AppColors.forRisk(riskLevel);
    return SizedBox(
      width: size,
      height: size,
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: probability),
        duration: const Duration(milliseconds: 900),
        curve: Curves.easeOutCubic,
        builder: (context, value, _) {
          return CustomPaint(
            painter: _RingPainter(value, color,
                Theme.of(context).brightness == Brightness.dark),
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text('${(value * 100).round()}%',
                      style: TextStyle(
                          fontSize: size * 0.22,
                          fontWeight: FontWeight.w700,
                          color: color)),
                  Text('risque',
                      style: TextStyle(
                          fontSize: size * 0.09,
                          color: Colors.grey.shade500)),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  final double value;
  final Color color;
  final bool dark;
  _RingPainter(this.value, this.color, this.dark);

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = size.width / 2 - 8;
    final stroke = size.width * 0.09;

    final track = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round
      ..color = (dark ? Colors.white : Colors.black).withOpacity(0.06);
    canvas.drawCircle(center, radius, track);

    final arc = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round
      ..color = color;
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      -math.pi / 2,
      2 * math.pi * value,
      false,
      arc,
    );
  }

  @override
  bool shouldRepaint(_RingPainter old) =>
      old.value != value || old.color != color;
}
