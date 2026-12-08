// CSM 281 Object-Oriented Programming with Java: one past end-of-semester paper
// (Frimpong Twum, 2018/19, 15 pages), transcribed from phone photos of pages 3 and 6–15.
// Pages 1–2 and 4–5 (questions 1–9 and 14–29) weren't photographed.
//
// Section A is multiple choice and true/false. Every answer was worked out independently; the
// photos carry no answer key. Where a question is badly worded or has more than one defensible
// answer, it says so in `sourceIssue`.
// Section B is three written questions; the model answers were compiled and run with JDK 21.

export type JavaPastTopic = "classes" | "inheritance" | "methods" | "exceptions" | "files";

export const JAVA_PAST_TOPICS: { id: JavaPastTopic; label: string }[] = [
  { id: "classes", label: "Classes, objects & encapsulation" },
  { id: "inheritance", label: "Inheritance & polymorphism" },
  { id: "methods", label: "Methods & scope" },
  { id: "exceptions", label: "Exceptions" },
  { id: "files", label: "Files & streams" },
];

export interface JavaPastQuestion {
  id: string;
  topic: JavaPastTopic;
  question: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  source: { pdf: string; page: number; originalNumber: string };
  sourceIssue?: string;
}

const SRC = "CSM 281 past paper (2018/19)";
const TF = ["True", "False"];

function q(
  n: number,
  page: number,
  topic: JavaPastTopic,
  question: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  extra: { code?: string; sourceIssue?: string } = {}
): JavaPastQuestion {
  return {
    id: `java-pq-${n}`,
    topic,
    question,
    options,
    correctIndex,
    explanation,
    source: { pdf: SRC, page, originalNumber: String(n) },
    ...extra,
  };
}

const STUDENT_CLASS = `public class Student
{
    private int idNum;
    private double gpa;
    public int getIdNum()
    {
        return idNum;
    }
    public double getGpa()
    {
        return gpa;
    }
    public void setIdNum(int num)
    {
        idNum = num;
    }
    public void setGpa(double gradePoint)
    {
        gpa = gradePoint;
    }
}`;

export const javaPastPaper: JavaPastQuestion[] = [
  // ── Page 3: true / false ──
  q(10, 3, "inheritance", "True or false: a subclass must define at least one constructor method whether or not its superclass constructor requires argument(s).", TF, 1,
    "False. A subclass only *has* to write a constructor when the superclass has no no-argument constructor (all its constructors need arguments): then the subclass needs a constructor that calls super(…) with arguments. If the superclass has a no-argument constructor, the subclass can write none and rely on Java's default constructor, which calls super() for it.",
    { sourceIssue: "The paper's wording is \"…if its superclass constructor method require argument(s) or not\". Read as \"whether or not\", the statement is false. If it were meant as \"if its superclass constructor requires arguments\", it would be true." }),
  q(11, 3, "inheritance", "True or false: a derived class method with the same name as a method of its base class, but a different parameter list, does not override the base class version.", TF, 0,
    "True. Overriding needs the same name **and** the same parameter types. With a different parameter list, the subclass method overloads the inherited one; the object then has both versions."),
  q(12, 3, "classes", "For the class below, the following statement is valid for assigning a value to the variable idNum:\n\nStudent someStudent = new Student();\nsomeStudent.idNum = 812;", ["False", "True"], 0,
    "False. new Student() is fine (the class declares no constructor, so Java supplies the default one), but idNum is private, so code outside Student can't use it: \"idNum has private access in Student\". Use someStudent.setIdNum(812) instead.",
    { code: STUDENT_CLASS }),
  q(13, 3, "inheritance", "True or false: if a superclass contains only constructors that require arguments, then we must create a subclass with constructors that define their own parameters.", TF, 1,
    "False. The subclass must have a constructor that calls super(…) with arguments as its first statement, but that constructor doesn't need parameters of its own. For example: public Bicycle() { super(2); }"),

  // ── Page 6 ──
  q(30, 6, "inheritance", "Which of the following statements is false?", [
    "A child class inherits from a parent class.",
    "A parent class inherits from a child class.",
    "Both of the preceding statements are false.",
    "Neither a nor b is false.",
  ], 1, "Inheritance goes one way: the child (subclass) extends the parent (superclass) and gets its members. A parent knows nothing about its children, so (b) is the false one."),
  q(31, 6, "files", "The statement File aFile = new File(\"myFile\"); creates a file ____.", [
    "on the disk in drive A",
    "on the hard drive (drive C)",
    "in the Temp folder on the hard drive (drive C)",
    "on the default disk drive in the default directory",
  ], 3, "A file name with no drive or folder is taken relative to the default directory: the folder the program runs from. Strictly, new File(…) only creates a File object that refers to that location; nothing is written to the disk until you create or write the file.",
    { sourceIssue: "On the paper the options are printed in the order a, c, b, d; here they are in a, b, c, d order. The answer, the default directory, is (d) either way." }),
  q(32, 6, "exceptions", "The catch block that begins catch(Exception e) can catch Exceptions of type ____.", [
    "IOException",
    "ArithmeticException",
    "both of the above",
    "none of the above",
  ], 2, "Both IOException and ArithmeticException are subclasses of Exception, and a catch block catches its own class and every subclass of it."),
  q(33, 6, "inheritance", "When a subclass method has the same name and argument types as a superclass method, the subclass method can ____ the superclass method.", [
    "override",
    "overload",
    "overuse",
    "overcompensate",
  ], 0, "Same name and same parameter types in a subclass is overriding. (Same name with different parameters would be overloading.)"),
  q(34, 6, "exceptions", "If you include three statements in a try block and follow the block with three catch blocks, and the second statement in the try block throws an Exception, then ____.", [
    "the first catch block executes",
    "only the second catch block executes",
    "the first two catch blocks execute",
    "the first matching catch block executes",
  ], 3, "The third statement is skipped. Java checks the catch blocks top to bottom and runs only the first whose type matches the exception (its class or a superclass of it), whichever position that is."),
  q(35, 6, "files", "A memory location that is used to temporarily hold data is a ____.", [
    "stream",
    "bulwark",
    "buffer",
    "channel",
  ], 2, "A buffer temporarily holds data on its way to or from a device such as a disk, so the program can move it in large blocks."),
  q(36, 6, "inheritance", "The keyword super always refers to the ____ of the class in which you use it.", [
    "child class",
    "subclass",
    "derived class",
    "parent class",
  ], 3, "super refers to the superclass (parent class): super(…) calls its constructor and super.method() calls its version of a method. The other three options all mean the subclass."),

  // ── Page 7 ──
  q(37, 7, "files", "The output from System.err and System.out ____ go to the same device.", [
    "can",
    "might",
    "cannot",
    "The answer depends on whether a mainframe or PC system is used.",
  ], 0, "Both are output streams that, by default, show on the same console, so they can go to the same device. They are separate so that one of them can be redirected (to a file, say) without the other."),
  q(38, 7, "inheritance", "The ability of one method name to work appropriately for different derived-class objects of the same parent class is termed?", [
    "Encapsulation",
    "Inheritance",
    "Polymorphism",
    "Object-oriented",
  ], 2, "Polymorphism (\"many forms\"): one call such as shape.area() runs the right overriding version for whichever subclass object it is."),
  q(39, 7, "inheritance", "If a superclass constructor requires arguments, its subclass ____.", [
    "must contain a constructor",
    "must not contain a constructor",
    "must contain a constructor that requires arguments",
    "must not contain a constructor that requires arguments",
  ], 0, "Java's default constructor would call super() with no arguments, which doesn't exist, so the subclass must write a constructor that calls super(…) with arguments. That constructor may or may not take parameters itself, so (c) is too strong."),
  q(40, 7, "inheritance", "If a superclass constructor requires arguments, any constructor of its subclasses must call the superclass constructor ____.", [
    "as the first statement",
    "at some time",
    "as the last statement",
    "multiple times if multiple arguments are involved",
  ], 0, "super(…) must be the first statement in the subclass constructor; anywhere else gives \"call to super must be first statement in constructor\"."),
  q(41, 7, "inheritance", "Within a subclass, you cannot override ____ methods.", [
    "public",
    "static",
    "private",
    "constructor",
  ], 1, "The textbook rule (Farrell) is that a subclass cannot override static methods (it can only hide them), final methods, or methods in a final class. Public methods are the ones you normally override.",
    { sourceIssue: "Strictly, (c) and (d) aren't overridable either: private methods aren't visible to a subclass (a same-named method there is a new method), and constructors aren't inherited. Static is the answer the textbook states; if you see private on a marking scheme, that's why." }),
  q(42, 7, "files", "Files consist of related ____.", [
    "records",
    "data segments",
    "fields",
    "archives",
  ], 0, "In the data hierarchy, a file is a collection of related records; a record is a collection of related fields; a field is a group of characters."),
  q(43, 7, "files", "The ____ package contains all the classes you use in file processing.", [
    "java.file",
    "java.lang",
    "java.io",
    "java.util",
  ], 2, "java.io (input/output) holds File, FileReader, FileWriter, PrintWriter, BufferedReader and IOException. There is no java.file package. (Scanner, which can read files, is in java.util.)"),

  // ── Page 8 ──
  q(44, 8, "classes", "If you create a data field or method that is ____, it can be used within its own class or in any classes extended from that class.", [
    "public",
    "private",
    "protected",
    "both a and b",
  ], 2, "protected gives access in the class itself and its subclasses (and the same package). private would block subclasses; public would allow everyone, not just subclasses."),
  q(45, 8, "classes", "Most class data fields are ____.", [
    "private",
    "public",
    "static",
    "final",
  ], 0, "Encapsulation: fields are private, and other classes reach them through public methods."),
  q(46, 8, "exceptions", "All Java Exceptions are ____.", [
    "Errors",
    "Throwables",
    "RuntimeExceptions",
    "Omissions",
  ], 1, "Throwable is the top of the hierarchy; Exception and Error both extend it. Not every Exception is a RuntimeException (IOException isn't), and Exceptions aren't Errors."),
  q(47, 8, "exceptions", "Which of the following statements is true?", [
    "Exceptions are more serious than Errors.",
    "Errors are more serious than Exceptions.",
    "Errors and Exceptions are equally serious.",
    "Exceptions and Errors are the same thing.",
  ], 1, "An Error (such as OutOfMemoryError) is a serious problem a program usually can't recover from, so you don't catch it. An Exception is a condition a program can handle."),
  q(48, 8, "methods", "A method is declared as public static void showResults(double d, int i). Which of the following is a correct method call?", [
    "showResults(double d, int i);",
    "showResults(12.2, 67);",
    "showResults(4, 99.7);",
    "Two of these are correct.",
  ], 1, "A call passes values, not declarations, so (a) is wrong. In (c), 4 can widen to double but 99.7 can't go into an int parameter. Only (b) matches: a double, then an int."),
  q(49, 8, "methods", "The method that ends the current application and returns control to the operating system is ____.", [
    "System.end()",
    "System.done()",
    "System.exit()",
    "System.abort()",
  ], 2, "System.exit(status) stops the JVM. By convention status 0 means success and non-zero means an error. The other three methods don't exist."),
  q(50, 8, "exceptions", "In object-oriented terminology, you ____ a procedure that might not complete correctly.", [
    "try",
    "handle",
    "catch",
    "encapsulate",
  ], 0, "You try a procedure that might fail (by putting it in a try block); the code that deals with a failure catches the exception."),

  // ── Page 9 ──
  q(51, 9, "exceptions", "A method that detects an error condition or Exception ____ an Exception, and a block of code that processes the error ____ the Exception.", [
    "throws, handles",
    "handles, catches",
    "try, catches",
    "throws, catches",
  ], 3, "The code that detects the problem throws the exception; the catch block that deals with it catches it."),
  q(52, 9, "exceptions", "A try block includes all of the following elements except ____.", [
    "the keyword try",
    "curly braces",
    "the keyword catch",
    "statements that might cause Exceptions",
  ], 2, "The try block is the keyword try, curly braces and the risky statements. The catch block is a separate block that follows it."),
  q(53, 9, "exceptions", "The segment of code that handles or takes appropriate action following an exception is a ____ block.", [
    "try",
    "throws",
    "catch",
    "handles",
  ], 2, "A catch block handles the exception. (throws is a clause in a method header, not a block; handles isn't a Java keyword.)"),
  q(54, 9, "files", "The File class enables you to ____.", [
    "open a file",
    "determine a file's size",
    "close a file",
    "all of the above",
  ], 1, "File describes a path: it can tell you whether a file exists, its size (length()), name, permissions, and can delete or create it. It doesn't open or close files; streams such as FileReader and PrintWriter do."),
  q(55, 9, "exceptions", "You ____ within a try block.", [
    "must place only a single statement",
    "can place any number of statements",
    "must place a catch block",
    "must place at least two statements",
  ], 1, "A try block can hold any number of statements. If one throws, the rest of the block is skipped."),
  q(56, 9, "exceptions", "Which methods can throw an Exception?", [
    "methods with a throws clause",
    "methods with both a throws clause and a catch block",
    "methods with a catch block",
    "any method",
  ], 3, "Any method can throw an exception. Unchecked exceptions (ArithmeticException, NullPointerException…) need no throws clause, and a method can throw even if it also catches others."),
  q(57, 9, "exceptions", "A method can ____.", [
    "check for errors but not handle them",
    "handle errors but not check for them",
    "either of the above",
    "neither of the above",
  ], 2, "A method can detect a problem and throw it for its caller to handle, or catch and handle exceptions that a method it called threw, without checking for them itself."),

  // ── Page 10 ──
  q(58, 10, "files", "The read() method must always be used with a(n) ____.", [
    "close()",
    "exceptions handler",
    "IOException",
    "error handler",
  ], 1, "read() is declared throws IOException, a checked exception, so every call must be inside a try/catch that handles it (or in a method that declares throws IOException).",
    { sourceIssue: "(c) is close: the handler is for IOException. But an exception is what's thrown, not something you use read() with, so (b), an exception handler, is the better answer." }),
  q(59, 10, "files", "Files always ____.", [
    "hold software instructions",
    "occupy a section of storage space",
    "remain open until the end of an application that uses them",
    "all of the above",
  ], 1, "Every file takes up space on a storage device. Many files hold data rather than instructions, and a program should close a file as soon as it's done with it."),
  q(60, 10, "files", "Data used by businesses is stored in a data hierarchy that includes the following items, from largest to smallest:", [
    "file, field, record, character",
    "file, record, field, character",
    "record, file, field, character",
    "record, field, file, character",
  ], 1, "A file holds records; a record holds fields; a field is made of characters."),
  q(61, 10, "files", "A group of characters that has meaning is a ____.", [
    "file",
    "field",
    "record",
    "byte",
  ], 1, "A field is a group of characters with a meaning, such as a name or an ID number."),
  q(62, 10, "files", "Before an application can read data from any file, the program must ____ the file.", [
    "create",
    "store",
    "open",
    "close",
  ], 2, "A file must be opened (by creating a stream object for it, e.g. new FileReader(\"data.txt\")) before it can be read."),
  q(63, 10, "files", "When you perform an input operation in a Java application, you use a ____.", [
    "pipeline",
    "moderator",
    "channel",
    "stream",
  ], 3, "Input comes through an input stream (System.in, FileInputStream…) and output goes through an output stream."),
  q(64, 10, "files", "The read() method returns a value of –1 when it encounters a(n) ____.", [
    "input error",
    "end-of-file condition",
    "integer",
    "negative value",
  ], 1, "read() returns each character as an int from 0 upward, so −1 can safely mean \"no more data\": the end of the file. An input error throws IOException instead."),

  // ── Page 11 ──
  q(65, 11, "methods", "Which of the following could be the last legally coded line of a method declared as public static int getVal(double sum)?", [
    "return;",
    "return 77;",
    "return 2.3;",
    "Any of these could be the last coded line of the method.",
  ], 1, "The method promises an int. return; returns nothing (only allowed in void methods), and 2.3 is a double, which can't silently become an int. Only return 77; works."),
  q(66, 11, "classes", "The concept of allowing a class's private data to be changed only by a class's own methods is known as ____.", [
    "structured logic",
    "object orientation",
    "information hiding",
    "data masking",
  ], 2, "Information hiding: outside code can only reach private fields through the class's methods. It is the core of encapsulation."),
  q(67, 11, "classes", "Suppose you declare an object as Book thisBook; Before you store data in thisBook, you ____.", [
    "also must explicitly allocate memory for it",
    "need not explicitly allocate memory for it",
    "must explicitly allocate memory for it only if it has a constructor",
    "can declare it to use no memory",
  ], 0, "Book thisBook; only declares a reference variable. You must still create the object with new, e.g. thisBook = new Book();, which allocates memory and runs a constructor."),
  q(68, 11, "classes", "The body of a class is always written ____.", [
    "in a single line, as the first statement in a class",
    "within parentheses",
    "between curly braces",
    "as a method call",
  ], 2, "public class Book { … }: everything that belongs to the class sits between its curly braces."),
  q(69, 11, "methods", "The portion of a program within which you can reference a variable is the variable's ____.", [
    "range",
    "space",
    "domain",
    "scope",
  ], 3, "Scope: from the variable's declaration to the end of the block it was declared in."),
  q(70, 11, "methods", "You can declare variables with the same name multiple times ____.", [
    "within a statement",
    "within a block",
    "within a method",
    "You never can declare multiple variables with the same name.",
  ], 2, "Within one method, separate blocks that don't overlap can each declare their own variable of the same name (two for loops can each have an int i). Within a single block, a second declaration of the same name is an error."),
];

/** Section B: written questions with model answers. */
export interface JavaWrittenPart {
  heading?: string;
  text?: string[];
  code?: string;
  output?: string;
}

export interface JavaWrittenQuestion {
  id: string;
  title: string;
  marks: string;
  question: string[];
  code?: string;
  parts: JavaWrittenPart[];
}

export const JAVA_Q1_CODE = `public class ASuperClass
{
    public ASuperClass()
    {
        System.out.println("In superclass constructor");
    }
}

public class ASubClass extends ASuperClass
{
    public ASubClass()
    {
        System.out.println("In subclass constructor");
    }
}

public class DemoConstructors
{
    public static void main(String[] args)
    {
        ASubClass child = new ASubClass();

        Scanner input = new Scanner(System.in);
        System.out.println("Please input Grade:");
        double passGrade = input.nextDouble();
        int y;
        int x = 10;
        int total = 0;
        if(passGrade >= 60)
        {
            if(passGrade>=75)
            {
                while(x != 0)
                {
                    y = x - 2;
                    total += y;
                    System.out.println(y);
                    --x;
                }
            }
            else
            {
                while(x<=100)
                {
                    y = (x += x);
                    System.out.println(y);
                    total += y;
                    x += 10;
                }
            }
        }
        else
        {
            while(x>0)
            {
                y = x * x;
                System.out.println(y += 2);
                total += y;
                x -= 2;
            }
        }
        System.out.println(total);
    }
}`;

export const JAVA_Q2_CODE = `public class Customer
{
    private int idNumber;
    private double balanceOwed;
    public Customer(int id, double bal)
    {
        idNumber = id;
        balanceOwed = bal;
    }
    public void display()
    {
        System.out.println("Customer #" + idNumber + " Balance $" + balanceOwed);
    }
}

public class PreferredCustomer extends Customer
{
    double discountRate;
    public PreferredCustomer(int id, double bal, double rate)
    {
        super(id, bal);
        discountRate = rate;
    }
    public void display()
    {
        super.display();
        System.out.println("Discount rate is " + discountRate);
    }
}

public class TestCustomers
{
    public static void main(String[] args)
    {
        Customer oneCust = new Customer(124, 123.45);
        PreferredCustomer onePCust = new PreferredCustomer(125, 3456.78, 0.15);
        oneCust.display();
        onePCust.display();
    }
}`;

const CONSTRUCTOR_LINES = "In superclass constructor\nIn subclass constructor\nPlease input Grade:";

export const javaWrittenQuestions: JavaWrittenQuestion[] = [
  {
    id: "java-b1",
    title: "Section B, Q1: give the program output",
    marks: "5 marks each",
    question: [
      "Give the program output for the following user input for variable passGrade: I. 59   II. 74   III. 80",
      "(The paper leaves out import java.util.Scanner; it must be at the top of the file for the program to compile.)",
    ],
    code: JAVA_Q1_CODE,
    parts: [
      {
        heading: "Before any input",
        text: [
          "new ASubClass() runs the superclass constructor first (Java inserts super(); at the top of ASubClass's constructor), then the subclass's. So every run starts with these three lines, then waits for the grade:",
        ],
        output: CONSTRUCTOR_LINES,
      },
      {
        heading: "I. passGrade = 59",
        text: [
          "59 >= 60 is false, so the outer else runs: while (x > 0) with x = 10, 8, 6, 4, 2.",
          "Each pass: y = x * x, then println(y += 2) adds 2 to y and prints the new y, which is then added to total.",
          "x = 10: y = 100 → 102 (total 102). x = 8: 64 → 66 (168). x = 6: 36 → 38 (206). x = 4: 16 → 18 (224). x = 2: 4 → 6 (230). x becomes 0 and the loop stops.",
        ],
        output: `${CONSTRUCTOR_LINES}\n102\n66\n38\n18\n6\n230`,
      },
      {
        heading: "II. passGrade = 74",
        text: [
          "74 >= 60 but not >= 75, so the inner else runs: while (x <= 100).",
          "y = (x += x) doubles x and gives y the new value; then x += 10.",
          "x = 10 → 20, prints 20, total 20, x = 30. x = 30 → 60, prints 60, total 80, x = 70. x = 70 → 140, prints 140, total 220, x = 150. 150 <= 100 is false, so it stops.",
        ],
        output: `${CONSTRUCTOR_LINES}\n20\n60\n140\n220`,
      },
      {
        heading: "III. passGrade = 80",
        text: [
          "80 >= 75, so while (x != 0) runs for x = 10 down to 1 (--x each pass).",
          "y = x − 2 prints 8, 7, 6, 5, 4, 3, 2, 1, 0, −1, and total = 8 + 7 + … + 0 + (−1) = 35.",
        ],
        output: `${CONSTRUCTOR_LINES}\n8\n7\n6\n5\n4\n3\n2\n1\n0\n-1\n35`,
      },
    ],
  },
  {
    id: "java-b2",
    title: "Section B, Q2: comments, relationships, output and class diagram",
    marks: "10 marks",
    question: [
      "a) Provide short comments for each line of the classes below.",
      "b) Discuss their relationships between the classes and give the exact program output when executed from console in the answer booklet.",
      "c) Draw the class diagram for your program.",
      "(The paper says: do not re-write the code; provide all your comments on the question paper.)",
    ],
    code: JAVA_Q2_CODE,
    parts: [
      {
        heading: "a) Comments",
        code: `public class Customer                              // a public class named Customer
{
    private int idNumber;                          // private field: the customer's ID
    private double balanceOwed;                    // private field: the amount owed
    public Customer(int id, double bal)            // constructor taking an ID and a balance
    {
        idNumber = id;                             // store the ID in the field
        balanceOwed = bal;                         // store the balance in the field
    }
    public void display()                          // public method that prints the customer
    {
        System.out.println("Customer #" + idNumber + " Balance $" + balanceOwed); // print ID and balance
    }
}

public class PreferredCustomer extends Customer    // subclass: a PreferredCustomer is a Customer
{
    double discountRate;                           // extra field (package access) for the discount
    public PreferredCustomer(int id, double bal, double rate) // constructor with ID, balance and rate
    {
        super(id, bal);                            // first, call Customer's constructor with id and bal
        discountRate = rate;                       // then store this class's own field
    }
    public void display()                          // overrides Customer's display()
    {
        super.display();                           // run Customer's display() first
        System.out.println("Discount rate is " + discountRate); // then print the discount rate
    }
}

public class TestCustomers                         // the class that runs the program
{
    public static void main(String[] args)         // program entry point
    {
        Customer oneCust = new Customer(124, 123.45);                           // create a Customer
        PreferredCustomer onePCust = new PreferredCustomer(125, 3456.78, 0.15); // create a PreferredCustomer
        oneCust.display();                         // Customer's display()
        onePCust.display();                        // PreferredCustomer's overriding display()
    }
}`,
      },
      {
        heading: "b) Relationships",
        text: [
          "Inheritance (is-a): PreferredCustomer extends Customer, so Customer is the superclass and PreferredCustomer the subclass. It inherits display() and contains idNumber and balanceOwed.",
          "Encapsulation: idNumber and balanceOwed are private, so even the subclass can't assign them. It passes id and bal to the superclass with super(id, bal).",
          "Constructor chaining: Customer's only constructor needs arguments, so PreferredCustomer's constructor must call super(id, bal) as its first statement.",
          "Overriding: PreferredCustomer.display() has the same signature as Customer.display(), so it overrides it, and reuses the parent's output with super.display().",
          "Association (uses): TestCustomers creates one object of each class and calls display() on each. It doesn't inherit from either class.",
        ],
      },
      {
        heading: "b) Output",
        text: ["oneCust.display() prints one line. onePCust.display() prints the Customer line (through super.display()) and then the discount line."],
        output: "Customer #124 Balance $123.45\nCustomer #125 Balance $3456.78\nDiscount rate is 0.15",
      },
      {
        heading: "c) Class diagram",
        text: [
          "Three boxes, each split into name, fields and methods (− private, + public, ~ package). A solid line with a hollow triangle runs from PreferredCustomer up to Customer (inheritance). Dashed arrows run from TestCustomers to Customer and to PreferredCustomer (it uses them). The diagram is drawn below.",
        ],
      },
    ],
  },
  {
    id: "java-b3",
    title: "Section B, Q3: the cafeteria survey program",
    marks: "10 marks",
    question: [
      "20 students were asked to rate on a scale of 1 to 5 the quality of food in the student cafeteria, with 1 being \"awful\" and 5 being \"excellent\". The responses given were as follows: 4, 2, 3, 4, 5, 1, 2, 2, 3, 4, 3, 4, 5, 2, 1, 5, 5, 4, 2, and 17. Develop an application program using JAVA to determine the frequency of each rating.",
      "NOTE: Your program must meet the following conditions:",
      "a) The responses are to be read from an input stream object in a class named \"SurveyResponse\" and saved to a file \"output.txt\" located on an external USB stick with volume label \"I\". The file is then returned to a calling method of another class for processing.",
      "b) A processing class named \"SurveyProcessor\" reads the survey responses from file \"output.txt\", and places the responses in an integer array. The frequency of each response is then determined while dealing with any exception(s) that might be thrown. The survey result is then returned to a calling method of another class.",
      "c) Class \"SurveyResults\" receives the survey results and write it to a file named \"surveyoutput.txt\", and also display it on an output stream object.",
      "d) Develop a JAVA application named \"TestSurveyApp\" to test your program.",
    ],
    parts: [
      {
        heading: "The plan",
        text: [
          "The trap is the last response, 17: it is outside 1–5. Counting with frequency[response]++ on an array of size 6 throws ArrayIndexOutOfBoundsException for it, and the question asks you to deal with exceptions, so catch it, report the bad value and carry on.",
          "File handling throws checked FileNotFoundException, which must also be caught or declared.",
          "Drive I: is written \"I:\\\\output.txt\" in Java (a single backslash would be an illegal escape character).",
        ],
      },
      {
        heading: "a) SurveyResponse.java",
        code: `import java.io.File;
import java.io.FileNotFoundException;
import java.io.InputStream;
import java.io.PrintWriter;
import java.util.Scanner;

// (a) Reads the responses from an input stream and saves them to a file.
public class SurveyResponse {
    public static final int NUMBER_OF_STUDENTS = 20;

    // Reads the responses from \`in\`, writes one per line to the file at \`path\`,
    // and returns that File so another class can process it.
    public File collect(InputStream in, String path) throws FileNotFoundException {
        Scanner input = new Scanner(in);
        File file = new File(path);
        PrintWriter writer = new PrintWriter(file);   // creates (or empties) the file
        System.out.println("Enter the " + NUMBER_OF_STUDENTS + " responses (1 to 5):");
        for (int i = 0; i < NUMBER_OF_STUDENTS && input.hasNextInt(); i++) {
            writer.println(input.nextInt());
        }
        writer.close();                                // flushes the data to the file
        return file;
    }
}`,
      },
      {
        heading: "b) SurveyProcessor.java",
        code: `import java.io.File;
import java.io.FileNotFoundException;
import java.util.Scanner;

// (b) Reads the responses from the file into an int array and counts each rating.
public class SurveyProcessor {

    // Returns frequency[r] = how many students gave rating r (index 0 is unused).
    public int[] process(File file) {
        int[] responses = new int[SurveyResponse.NUMBER_OF_STUDENTS];
        int count = 0;

        try {
            Scanner reader = new Scanner(file);
            while (reader.hasNextInt() && count < responses.length) {
                responses[count] = reader.nextInt();
                count++;
            }
            reader.close();
        } catch (FileNotFoundException e) {
            System.out.println("Could not open " + file.getPath() + ": " + e.getMessage());
        }

        int[] frequency = new int[6];            // indexes 0..5; we use 1..5
        for (int i = 0; i < count; i++) {
            try {
                frequency[responses[i]]++;       // 17 has no box, so this throws
            } catch (ArrayIndexOutOfBoundsException e) {
                System.out.println("Invalid response ignored: " + responses[i]);
            }
        }
        return frequency;
    }
}`,
      },
      {
        heading: "c) SurveyResults.java",
        code: `import java.io.FileNotFoundException;
import java.io.PrintStream;
import java.io.PrintWriter;

// (c) Writes the results to surveyoutput.txt and shows them on an output stream.
public class SurveyResults {

    public void report(int[] frequency, PrintStream screen) {
        try {
            PrintWriter file = new PrintWriter("surveyoutput.txt");
            file.printf("%-8s%10s%n", "Rating", "Frequency");
            screen.printf("%-8s%10s%n", "Rating", "Frequency");
            for (int rating = 1; rating < frequency.length; rating++) {
                file.printf("%-8d%10d%n", rating, frequency[rating]);
                screen.printf("%-8d%10d%n", rating, frequency[rating]);
            }
            file.close();
        } catch (FileNotFoundException e) {
            screen.println("Could not write surveyoutput.txt: " + e.getMessage());
        }
    }
}`,
      },
      {
        heading: "d) TestSurveyApp.java",
        code: `import java.io.File;
import java.io.FileNotFoundException;

// (d) Ties the three classes together.
public class TestSurveyApp {
    public static void main(String[] args) {
        String path = "I:\\\\output.txt";          // output.txt on the USB stick labelled I
        if (args.length > 0) path = args[0];     // lets you test without the stick

        try {
            File responses = new SurveyResponse().collect(System.in, path);
            int[] frequency = new SurveyProcessor().process(responses);
            new SurveyResults().report(frequency, System.out);
        } catch (FileNotFoundException e) {
            System.out.println("Could not create " + path + ": " + e.getMessage());
        }
    }
}`,
      },
      {
        heading: "Output",
        text: [
          "Typing the 20 responses (4 2 3 4 5 1 2 2 3 4 3 4 5 2 1 5 5 4 2 17) gives this on the screen, and the same table in surveyoutput.txt. Rating 1 appears twice, 2 five times, 3 three times, 4 five times and 5 four times: 19 valid responses plus the rejected 17.",
          "Without a drive I:, the program prints \"Could not create I:\\output.txt: …\" instead of crashing.",
        ],
        output: "Enter the 20 responses (1 to 5):\nInvalid response ignored: 17\nRating   Frequency\n1                2\n2                5\n3                3\n4                5\n5                4",
      },
    ],
  },
];

/** What from the photographed paper isn't here. */
export const JAVA_PAST_PAPER_OMITTED: { what: string; reason: string }[] = [
  { what: "Questions 1–9 and 14–29", reason: "Pages 1–2 and 4–5 of the paper weren't in the photos." },
];
