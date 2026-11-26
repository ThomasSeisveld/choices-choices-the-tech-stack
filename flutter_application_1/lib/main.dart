import 'package:material_ui/material_ui.dart';

void main() {
  runApp(MyApp());

}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false, //removes label

      home: Scaffold(                               //body
        backgroundColor: Colors.blue[100],  

        appBar: AppBar(                             //navbar
          title: Text("Navbar"),
          backgroundColor: Colors.white,
          elevation: 0,
        ),

        body: Center(                               //main

          child: Container(                         //container

            height: 300,
            width: 300,
            padding: EdgeInsets.all(25),
            decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20)
            ),
          
              child: Text(                          //paragraph
                "Container",
                style: TextStyle(
                  color: Colors.black,
                  fontSize: 28,
                ),
              ),
         ),
        ),
      
        bottomNavigationBar: Container(             //footer
          height: 50,
          color: Colors.white,
          
          child: Center(
            child: Text(
              "Footer",
              style: TextStyle(
                color: Colors.black,
                fontSize: 20,
              ),
            ),
          ),
        ),
      ),
    );
  }
}