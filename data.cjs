const tables={
 students:["student_id name city marks",{},[
 [[1,"Aarav","Delhi",76],[2,"Meera","Pune",92],[3,"Kabir","Delhi",85],[4,"Zoya","Jaipur",80],[5,"Ishaan","Pune",68],[6,"Diya","Mohali",96]],
 [[8,"Arun","Kochi",98],[10,"Sara","Kochi",85],[11,"Raj","Kochi",82],[14,"Alia","Pune",65],[15,"Ira","Delhi",86],[19,"Pari","Delhi",84],[23,"Raj","Delhi",74],[24,"Ali","Pune",70]],
 [[1,"Amy","Agra",90],[3,"Nia","Kota",89],[4,"Bina","Agra",91],[6,"Kai","Goa",84],[7,"Ina","Kota",81],[9,"Mo","Delhi",100],[10,"Joy","Agra",60],[11,"Kim","Delhi",71]]
 ]],
 departments:["dept_id dept_name",{},[
 [[10,"Engineering"],[20,"Sales"],[30,"Design"],[40,"Finance"]],
 [[1,"Support"],[3,"Legal"],[8,"Tech"],[12,"Sales"],[17,"Marketing"]],
 [[7,"IT"],[11,"Marketing"],[40,"Research"],[44,"Sales"]]
 ]],
 employees:["emp_id emp_name dept_id manager_id salary",{dept_id:"departments.dept_id",manager_id:"employees.emp_id"},[
 [[1,"Sana",10,null,90000],[2,"Dev",10,1,75000],[3,"Aman",20,null,70000],[4,"Anya",20,3,80000],[5,"Ravi",30,1,60000],[6,"Tara",null,3,52000],[7,"Noor",10,2,90000]],
 [[2,"Tim",3,null,63000],[4,"Om",8,null,54000],[5,"Lia",8,4,80000],[6,"Leo",null,null,94000],[8,"Raj",3,2,62000],[9,"Siya",3,2,47000],[10,"Bob",12,6,90000],[11,"Ria",12,10,90000]],
 [[2,"Asha",7,null,88000],[3,"Ben",11,2,88000],[5,"Anu",7,2,88000],[7,"Kai",7,5,85000],[8,"Joy",44,3,45000],[11,"Jai",44,8,61000],[17,"Lea",null,8,85000]]
 ]],
 customers:["customer_id name city",{},[
 [[1,"Riya","Delhi"],[2,"Karan","Pune"],[3,"Adil","Delhi"],[4,"Maya","Jaipur"],[5,"Zain","Pune"]],
 [[3,"Tia","Agra"],[4,"Ish","Agra"],[7,"Sara","Shimla"],[9,"Asha","Pune"],[20,"Nia","Goa"]],
 [[1,"Rina","Surat"],[9,"Rina","Goa"],[11,"Joe","Goa"],[12,"Mia","Delhi"]]
 ]],
 orders:["order_id customer_id status",{customer_id:"customers.customer_id"},[
 [[101,1,"paid"],[102,2,"paid"],[103,1,"paid"],[104,3,"cancelled"],[105,4,"paid"],[106,2,"pending"]],
 [[1,4,"paid"],[2,9,"cancelled"],[3,7,"paid"],[4,7,"paid"],[7,3,"pending"],[8,3,"paid"],[9,4,"paid"]],
 [[2,1,"paid"],[6,9,"paid"],[7,11,"cancelled"],[9,1,"cancelled"],[12,9,"paid"]]
 ]],
 order_items:["item_id order_id quantity unit_price",{order_id:"orders.order_id"},[
 [[1,101,2,500],[2,101,1,300],[3,102,3,400],[4,103,1,900],[5,104,4,700],[6,105,2,300],[7,106,1,800]],
 [[3,1,2,750],[4,2,2,1100],[5,3,1,500],[6,4,1,500],[7,7,2,820],[8,8,5,380],[9,9,1,320],[10,4,1,700]],
 [[1,2,2,750],[3,6,1,1500],[5,7,1,1900],[6,9,2,500],[8,12,5,110]]
 ]]
};
const S="students",E="departments employees",C="customers orders",O=C+" order_items";
const questions=[
 ["Top scorers","Show the name and marks of students who scored at least 85. List the highest marks first.",S,[85],1,"SELECT name, marks FROM students WHERE marks >= 85 ORDER BY marks DESC"],
 ["Cities on the list","Show each city with at least one student scoring above 80. Include each city once, in alphabetical order.",S,[80],1,"SELECT DISTINCT city FROM students WHERE marks > 80 ORDER BY city"],
 ["Lowest two scores","Return the two lowest scores with student names. Show name first, then marks, in ascending score order.",S,[2],1,"SELECT name, marks FROM students ORDER BY marks ASC LIMIT 2"],
 ["City averages","Show each city and its average marks. Include only cities with at least two students. Any row order is fine.",S,[2],0,"SELECT city, AVG(marks) AS average_marks FROM students GROUP BY city HAVING COUNT(*) >= 2"],
 ["Department directory","List employee names and their department names. Include only employees assigned to a department. Any row order is fine.",E,[],0,"SELECT emp_name, dept_name FROM employees e JOIN departments d ON e.dept_id=d.dept_id"],
 ["Everyone on the team","Show every employee’s name and department name. Display 'Unassigned' for missing departments. Sort by employee name A–Z.",E,["Unassigned"],1,"SELECT emp_name, COALESCE(dept_name,'Unassigned') AS department FROM employees e LEFT JOIN departments d ON e.dept_id=d.dept_id ORDER BY emp_name"],
 ["Department headcount","Return each department name and its employee count, including departments with zero employees. Any row order is fine.",E,[0],0,"SELECT dept_name,COUNT(emp_id) AS headcount FROM departments d LEFT JOIN employees e ON d.dept_id=e.dept_id GROUP BY d.dept_id"],
 ["Reporting lines","Return each employee’s name and their direct manager’s name. Omit employees without a manager. Sort by employee name A–Z.",E,[],1,"SELECT e.emp_name, m.emp_name AS manager FROM employees e JOIN employees m ON e.manager_id=m.emp_id ORDER BY e.emp_name"],
 ["Quiet customers","Show the ID and name of every customer with no paid orders. Customers with no orders at all also qualify. Any row order is fine.",C,["paid"],0,"SELECT c.customer_id,name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id=c.customer_id AND o.status='paid')"],
 ["Above the average","List employee names and salaries for everyone earning more than the company-wide average salary. Any row order is fine.",E,[],0,"SELECT emp_name,salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees)"],
 ["Paid revenue","For each customer with paid orders, show customer ID, name and total paid revenue. Each item contributes quantity × unit price. Show highest revenue first.",O,["paid"],1,"SELECT c.customer_id,name,SUM(quantity*unit_price) AS total_revenue FROM customers c JOIN orders o ON c.customer_id=o.customer_id JOIN order_items i ON i.order_id=o.order_id WHERE status='paid' GROUP BY c.customer_id ORDER BY total_revenue DESC"],
 ["Repeat buyers","Show each customer ID, name and number of distinct paid orders for customers with at least two paid orders. Any row order is fine.",C,["paid",2],0,"SELECT c.customer_id,name,COUNT(DISTINCT order_id) AS paid_orders FROM customers c JOIN orders o ON o.customer_id=c.customer_id WHERE status='paid' GROUP BY c.customer_id HAVING COUNT(DISTINCT order_id)>=2"],
 ["Second-highest salary","Return the second-highest distinct salary as a single value. Employees sharing a salary count as one salary level.",E,[1,2],0,"SELECT MAX(salary) AS salary FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)"],
 ["Department leaders","Show department name, employee name and salary for the highest earners in each department. Include ties and omit unassigned employees. Any row order is fine.",E,[],0,"SELECT dept_name,emp_name,salary FROM departments d JOIN employees e ON e.dept_id=d.dept_id WHERE salary=(SELECT MAX(salary) FROM employees x WHERE x.dept_id=e.dept_id)"],
 ["Outearning the boss","List employees who earn more than their direct manager. Return employee name, manager name and the positive salary difference. Any row order is fine.",E,[],0,"SELECT e.emp_name,m.emp_name AS manager,e.salary-m.salary AS difference FROM employees e JOIN employees m ON e.manager_id=m.emp_id WHERE e.salary>m.salary"],
 ["Revenue by city","For cities with at least 1,500 in paid revenue, show city, distinct paying customer count and total paid revenue. Use quantity × unit price. Sort by revenue, highest first.",O,["paid",1500],1,"SELECT city,COUNT(DISTINCT c.customer_id) AS buyers,SUM(quantity*unit_price) AS revenue FROM customers c JOIN orders o ON c.customer_id=o.customer_id JOIN order_items i ON i.order_id=o.order_id WHERE status='paid' GROUP BY city HAVING SUM(quantity*unit_price)>=1500 ORDER BY revenue DESC"]
];
questions.push(
 ["Orders and buyers","Show every order ID, the customer’s name and the order status. Sort by order ID from smallest to largest.",C,[],1,"SELECT order_id, name, status FROM orders JOIN customers USING(customer_id) ORDER BY order_id"],
 ["Paid orders per buyer","For every customer, return ID, name and number of paid orders. Include customers with zero paid orders. Sort by customer ID.",C,['paid',0],1,"SELECT c.customer_id, c.name, COUNT(o.order_id) AS paid_orders FROM customers c LEFT JOIN orders o ON o.customer_id=c.customer_id AND o.status='paid' GROUP BY c.customer_id ORDER BY c.customer_id"],
 ["Who's on each team?","Show each employee who has a manager, the manager’s name and the employee’s department name. Include employees without departments using NULL. Sort by employee ID.",E,[],1,"SELECT e.emp_name,m.emp_name AS manager,dept_name FROM employees e JOIN employees m ON e.manager_id=m.emp_id LEFT JOIN departments d ON e.dept_id=d.dept_id ORDER BY e.emp_id"],
 ["From buyer to item","For every item in a paid order, show the customer’s name, order ID, item ID and quantity. Sort by item ID from smallest to largest.",O,['paid'],1,"SELECT c.name, o.order_id, i.item_id, i.quantity FROM customers c JOIN orders o ON c.customer_id=o.customer_id JOIN order_items i ON i.order_id=o.order_id WHERE o.status='paid' ORDER BY i.item_id"],
 ["Customer spend","Show every customer’s ID, name and total paid spend. Each item costs quantity × unit price. Show zero for customers without paid orders. Sort by customer ID.",O,['paid',0],1,"SELECT c.customer_id, c.name, COALESCE(SUM(i.quantity*i.unit_price),0) AS paid_spend FROM customers c LEFT JOIN orders o ON c.customer_id=o.customer_id AND o.status='paid' LEFT JOIN order_items i ON i.order_id=o.order_id GROUP BY c.customer_id ORDER BY c.customer_id"]
);
module.exports={tables,questions}
