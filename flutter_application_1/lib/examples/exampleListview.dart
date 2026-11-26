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

        body: ListView(
          scrollDirection: Axis.vertical,

          children: [
            // 1st box
            Container(
              height: 300,
              color: Colors.deepPurple,
            ), 

            // 2nd box
            Container(
              height: 300,
              color: Colors.deepPurple[200],
            ), 

            // 3rd box 
            Container(
              height: 400,
              color: Colors.deepPurple[400],
            ), 
          ],
        ),
      ),
    ); 
  }
}
