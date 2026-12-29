CREATE TABLE departments(dept_id INTEGER, dept_name TEXT);
INSERT INTO departments VALUES (10,'Data'),(20,'Billing'),(30,'Dispatch'),(40,'Legal');
CREATE TABLE employees(emp_id INTEGER, name TEXT, dept_id INTEGER, manager_id INTEGER, salary INTEGER, hire_date TEXT, email TEXT);
INSERT INTO employees VALUES
(1,'Asha',10,NULL,150000,'2019-03-01','asha@co.com'),
(2,'Ben',10,1,120000,'2020-06-15','ben@co.com'),
(3,'Carla',10,1,120000,'2021-01-10','carla@co.com'),
(4,'Dev',10,2,125000,'2022-09-01','dev@co.com'),
(5,'Ella',20,1,90000,'2020-02-20','ella@co.com'),
(6,'Farid',20,5,70000,'2023-04-04',NULL),
(7,'Grace',20,5,95000,'2021-11-30','grace@co.com'),
(8,'Hugo',30,1,80000,'2018-07-07','hugo@co.com'),
(9,'Ines',30,8,60000,'2023-12-12','ines@co.com'),
(10,'Jon',NULL,1,65000,'2024-05-05','jon@co.com');
CREATE TABLE customers(customer_id INTEGER, name TEXT, city TEXT, signup_date TEXT, email TEXT);
INSERT INTO customers VALUES
(1,'Maya','Chicago','2025-01-05','maya@x.com'),
(2,'Noah','Peoria','2025-01-20','noah@x.com'),
(3,'Omar','Chicago','2025-02-11','omar@x.com'),
(4,'Priya','Austin','2025-02-25','MAYA@x.com'),
(5,'Quinn','Peoria','2025-03-02',NULL),
(6,'Rosa','Austin','2025-03-15','rosa@x.com');
CREATE TABLE products(product_id INTEGER, name TEXT, category TEXT, price REAL);
INSERT INTO products VALUES (1,'Laptop','Tech',1000),(2,'Mouse','Tech',25),(3,'Desk','Home',300),(4,'Lamp','Home',40),(5,'Pen','Office',2);
CREATE TABLE orders(order_id INTEGER, customer_id INTEGER, order_date TEXT, status TEXT, amount REAL);
INSERT INTO orders VALUES
(101,1,'2025-01-10','complete',1025),
(102,1,'2025-02-14','complete',300),
(103,2,'2025-02-01','cancelled',40),
(104,2,'2025-02-20','complete',1000),
(105,3,'2025-03-03','complete',50),
(106,1,'2025-03-20','complete',80),
(107,3,'2025-03-21','returned',300),
(108,4,'2025-03-25','complete',340),
(109,2,'2025-04-02','complete',25),
(110,1,'2025-04-15','complete',600);
CREATE TABLE order_items(order_id INTEGER, product_id INTEGER, qty INTEGER, unit_price REAL);
INSERT INTO order_items VALUES
(101,1,1,1000),(101,2,1,25),(102,3,1,300),(103,4,1,40),(104,1,1,1000),(105,2,2,25),
(106,4,2,40),(107,3,1,300),(108,3,1,300),(108,4,1,40),(109,2,1,25),(110,3,2,300);
CREATE TABLE logins(user_id INTEGER, login_date TEXT);
INSERT INTO logins VALUES
(1,'2025-03-01'),(1,'2025-03-02'),(1,'2025-03-03'),(1,'2025-03-05'),
(2,'2025-03-01'),(2,'2025-03-03'),(2,'2025-03-04'),
(3,'2025-03-02'),(3,'2025-03-02'),(3,'2025-03-03'),(3,'2025-03-04'),(3,'2025-03-05');
CREATE TABLE transactions(txn_id INTEGER, account_id INTEGER, txn_date TEXT, type TEXT, amount REAL);
INSERT INTO transactions VALUES
(1,500,'2025-01-01','credit',1000),(2,500,'2025-01-03','debit',200),(3,500,'2025-01-07','debit',300),
(4,501,'2025-01-02','credit',500),(5,501,'2025-01-02','debit',50),(6,501,'2025-01-09','credit',250),
(7,502,'2025-01-05','credit',75),(8,500,'2025-01-07','debit',300);
CREATE TABLE trips(trip_id INTEGER, unit_id TEXT, dispatched_at TEXT, arrived_at TEXT, status TEXT, miles REAL);
INSERT INTO trips VALUES
(1,'M1','2025-06-01 08:00','2025-06-01 08:09','complete',12),
(2,'M1','2025-06-01 09:30','2025-06-01 09:42','complete',8),
(3,'M2','2025-06-01 08:05','2025-06-01 08:25','complete',20),
(4,'M2','2025-06-01 10:00',NULL,'cancelled',0),
(5,'M1','2025-06-02 07:15','2025-06-02 07:22','complete',5),
(6,'M3','2025-06-02 11:00','2025-06-02 11:15','complete',15);
CREATE TABLE claims(claim_id INTEGER, trip_id INTEGER, payer TEXT, billed REAL, paid REAL, submitted TEXT);
INSERT INTO claims VALUES
(9001,1,'Medicare',900,700,'2025-06-03'),(9002,2,'Aetna',800,800,'2025-06-03'),
(9003,3,'Medicare',1200,0,'2025-06-04'),(9004,3,'Medicare',1200,950,'2025-06-20'),(9005,99,'Aetna',500,NULL,'2025-06-05');
CREATE TABLE customer_updates(customer_id INTEGER, name TEXT, city TEXT, updated_at TEXT);
INSERT INTO customer_updates VALUES
(1,'Maya','Chicago','2025-04-01'),(2,'Noah','Denver','2025-04-02'),(2,'Noah','Boston','2025-04-05'),
(3,'Omar','Chicago','2025-04-01'),(3,'Omar','Chicago','2025-04-01'),(7,'Sam','Reno','2025-04-06');
CREATE TABLE dim_customer(sk INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER, name TEXT, city TEXT, valid_from TEXT, valid_to TEXT, is_current INTEGER);
INSERT INTO dim_customer(customer_id,name,city,valid_from,valid_to,is_current) VALUES
(1,'Maya','Chicago','2025-01-05','9999-12-31',1),
(2,'Noah','Peoria','2025-01-20','9999-12-31',1),
(3,'Omar','Boston','2025-02-11','2025-03-01',0),
(3,'Omar','Chicago','2025-03-01','9999-12-31',1);
CREATE TABLE src_accounts(id INTEGER, name TEXT, balance REAL, updated_at TEXT);
INSERT INTO src_accounts VALUES (1,'A',100,'2025-05-01'),(2,'B',250,'2025-05-03'),(3,'C',75,'2025-05-02'),(5,'E',60,'2025-05-04');
CREATE TABLE tgt_accounts(id INTEGER PRIMARY KEY, name TEXT, balance REAL, updated_at TEXT, is_deleted INTEGER DEFAULT 0);
INSERT INTO tgt_accounts VALUES (1,'A',100,'2025-05-01',0),(2,'B',200,'2025-05-01',0),(3,'C',75,'2025-05-02',0),(4,'D',10,'2025-04-20',0);
CREATE TABLE cdc_events(seq INTEGER, op TEXT, id INTEGER, name TEXT, balance REAL);
INSERT INTO cdc_events VALUES (1,'U',1,'A',120),(2,'I',6,'F',30),(3,'U',1,'A',140),(4,'D',4,NULL,NULL),(5,'U',6,'F',35),(6,'D',6,NULL,NULL),(7,'I',7,'G',90);
CREATE TABLE etl_watermark(table_name TEXT, last_loaded TEXT);
INSERT INTO etl_watermark VALUES ('accounts','2025-05-01'),('orders','2025-03-15');
CREATE TABLE load_audit(run_id INTEGER, table_name TEXT, rows_read INTEGER, rows_loaded INTEGER, status TEXT, started_at TEXT, ended_at TEXT);
INSERT INTO load_audit VALUES
(1,'orders',100,100,'ok','2025-05-01 01:00','2025-05-01 01:04'),(2,'claims',50,48,'ok','2025-05-01 01:05','2025-05-01 01:07'),
(3,'orders',110,110,'ok','2025-05-02 01:00','2025-05-02 01:05'),(4,'claims',55,0,'failed','2025-05-02 01:05','2025-05-02 01:06'),
(5,'orders',20,20,'ok','2025-05-03 01:00','2025-05-03 01:01');
CREATE TABLE readings(device_id TEXT, read_at TEXT, temp REAL);
INSERT INTO readings VALUES ('d1','2025-07-01 00:00',70),('d1','2025-07-01 01:00',NULL),('d1','2025-07-01 02:00',NULL),('d1','2025-07-01 03:00',76),
('d2','2025-07-01 00:00',65),('d2','2025-07-01 01:00',65),('d2','2025-07-01 03:00',90);
CREATE TABLE monthly_sales(region TEXT, month TEXT, amount REAL);
INSERT INTO monthly_sales VALUES ('East','Jan',100),('East','Feb',150),('East','Mar',130),('West','Jan',90),('West','Mar',200);
