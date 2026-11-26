import 'package:material_ui/material_ui.dart';

void main() {
  runApp(MyApp());

}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,

      home: Scaffold(

        body: Column(
          crossAxisAlignment: CrossAxisAlignment.center,

          children: [
            // 1st box
            Container(
              height: 200,
              color: Colors.deepPurple,
            ), 

            // 2nd box
            Container(
              height: 200,
              color: Colors.deepPurple[200],
            ), 

            // 3rd box 
            Container(
              height: 200,
              color: Colors.deepPurple[400],
            ), 
          ],
        ),
      ),
    ); 
  }
}
