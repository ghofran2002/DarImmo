import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:latlong2/latlong.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('pinch zoom and pan work on Android', (tester) async {
    final controller = MapController();
    await tester.pumpWidget(
      MaterialApp(
        home: SizedBox(
          width: 400,
          height: 600,
          child: FlutterMap(
            mapController: controller,
            options: const MapOptions(
              initialCenter: LatLng(36.8784, 10.3247),
              initialZoom: 8,
              interactionOptions: InteractionOptions(
                flags: InteractiveFlag.all,
              ),
            ),
            children: const [ColoredBox(color: Colors.blue)],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final initialZoom = controller.camera.zoom;
    final zoomInFirstFinger = await tester.startGesture(
      const Offset(180, 300),
      pointer: 1,
    );
    final zoomInSecondFinger = await tester.startGesture(
      const Offset(220, 300),
      pointer: 2,
    );
    await tester.pump();
    await zoomInFirstFinger.moveTo(const Offset(140, 300));
    await zoomInSecondFinger.moveTo(const Offset(260, 300));
    await tester.pump(const Duration(milliseconds: 50));
    final zoomedIn = controller.camera.zoom;
    await zoomInFirstFinger.up();
    await zoomInSecondFinger.up();
    await tester.pumpAndSettle();
    expect(zoomedIn, greaterThan(initialZoom));

    final zoomOutFirstFinger = await tester.startGesture(
      const Offset(130, 300),
      pointer: 3,
    );
    final zoomOutSecondFinger = await tester.startGesture(
      const Offset(270, 300),
      pointer: 4,
    );
    await tester.pump();
    await zoomOutFirstFinger.moveTo(const Offset(175, 300));
    await zoomOutSecondFinger.moveTo(const Offset(225, 300));
    await tester.pump(const Duration(milliseconds: 50));
    final zoomedOut = controller.camera.zoom;
    await zoomOutFirstFinger.up();
    await zoomOutSecondFinger.up();
    await tester.pumpAndSettle();
    expect(zoomedOut, lessThan(zoomedIn));

    final initialCenter = controller.camera.center;
    final panGesture = await tester.startGesture(
      const Offset(180, 300),
      pointer: 5,
    );
    await panGesture.moveBy(const Offset(60, 0));
    await tester.pump(const Duration(milliseconds: 50));
    await panGesture.up();
    await tester.pumpAndSettle();
    expect(controller.camera.center, isNot(initialCenter));
  });
}
