import 'package:flutter/material.dart';

/// Tiny 7-day bar chart, dependency-free. Animates bars up on build.
class MiniBarChart extends StatelessWidget {
  final List<int> values;
  final Color color;
  const MiniBarChart({required this.values, required this.color, super.key});

  @override
  Widget build(BuildContext context) {
    final maxV = (values.isEmpty ? 1 : values.reduce((a, b) => a > b ? a : b))
        .clamp(1, 1 << 30);
    const labels = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
    return SizedBox(
      height: 70,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: List.generate(values.length, (i) {
          final frac = values[i] / maxV;
          return Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0, end: frac),
                  duration: Duration(milliseconds: 500 + i * 60),
                  curve: Curves.easeOutCubic,
                  builder: (_, v, __) => Container(
                    margin: const EdgeInsets.symmetric(horizontal: 3),
                    height: 46 * v + 4,
                    decoration: BoxDecoration(
                      color: values[i] == 0
                          ? color.withOpacity(0.18)
                          : color.withOpacity(0.85),
                      borderRadius: BorderRadius.circular(6),
                    ),
                  ),
                ),
                const SizedBox(height: 6),
                Text(labels[i % 7],
                    style: TextStyle(
                        fontSize: 10, color: Colors.grey.shade500)),
              ],
            ),
          );
        }),
      ),
    );
  }
}
