# Документація запитів

### Запит 1: Отримання товарів певного бренду

### Бізнес-питання
Які товари вибраного бренду є в наявності, яка їхня ціна та кількість на складі?

### SQL-запит
```sql
SELECT p.product_id, p.product_title, p.product_price, p.product_stock_quantity, b.brand_title 
    FROM product AS p
    INNER JOIN brand AS b ON b.brand_id = p.brand_id
    WHERE p.product_stock_quantity > 0 AND p.brand_id = ${brand_id}
    ORDER BY p.product_price DESC, p.product_id 
    LIMIT ${limit}
    OFFSET ${offset}
```

### Пояснення
* `INNER JOIN` об'єднує таблиці `product` та `brand` за ідентифікатором бренду, щоб отримати назву бренду кожного товару
* `product_stock_quantity > 0` залишає лише товари, які є в наявності
* `brand_id = ${brand_id}` дозволяє отримати товари конкретного бренду
* `ORDER BY` сортує товари за ціною у спадному порядку. Якщо ціни однакові, додаткове сортування виконується за id товару
* `LIMIT` обмежує кількість записів, а `OFFSET` визначає кількість записів, які потрібно пропустити

### Приклад виводу
Наприклад `brand_id = 1`.

| product_id | product_title | product_price | product_stock_quantity | brand_title |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Lipgloss | 450 | 25 | Kiko Milano |

### Запит 2. Отримання активних клієнтів та їхніх замовлень

### Бізнес-питання
Які клієнти є активними, які замовлення вони оформлювали та який статус мають ці замовлення?

### SQL-запит
```sql
SELECT c.customer_id, c.customer_first_name || ' ' || c.customer_last_name AS customer_full_name, c.customer_email, o.orders_id, o.orders_date, o.orders_status
    FROM customer AS c
    LEFT JOIN orders AS o ON c.customer_id = o.customer_id
    WHERE c.customer_deleted_at IS NULL
    ORDER BY c.customer_id, o.orders_id
    LIMIT ${limit}
    OFFSET ${offset}
```

### Пояснення
* `LEFT JOIN` об'єднує таблиці `customer` та `orders`. Завдяки цьому в результат потрапляють усі активні клієнти, навіть якщо вони ще не мають замовлень
* `customer_deleted_at IS NULL` залишає лише клієнтів, які не були деактивовані
* `ORDER BY` сортує результати за id клієнта, а потім за id замовлення
* `LIMIT` обмежує кількість записів, а `OFFSET` визначає кількість записів, які потрібно пропустити

### Приклад виводу

| customer_id | customer_full_name | customer_email | orders_id | orders_date | orders_status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Anna Smith | anna.smith@example.com | 1 | 2026-10-20 | Delivered |
| 1 | Anna Smith | anna.smith@example.com | 4 | 2026-10-23 | Delivered |
| 1 | Anna Smith | anna.smith@example.com | 7 | 2026-11-02 | Shipped |
| 1 | Anna Smith | anna.smith@example.com | 8 | 2026-11-03 | Cancelled |
| 2 | Emma Johnson | emma.johnson@example.com | 2 | 2026-10-21 | Delivered |
| 2 | Emma Johnson | emma.johnson@example.com | 5 | 2026-10-24 | Delivered |
| 3 | Olivia Brown | olivia.brown@example.com | 3 | 2026-10-22 | Delivered |
| 3 | Olivia Brown | olivia.brown@example.com | 6 | 2026-11-01 | New |
| 4 | James Wilson | james.wilson@example.com | NULL | NULL | NULL |

### Запит 3. Рейтинг найприбутковіших товарів

### Бізнес-питання
Які товари приносять найбільший дохід від доставлених замовлень, скільки одиниць кожного товару було продано та яке місце вони займають у рейтингу?

### SQL-запит
```sql
WITH product_sales AS (
        SELECT 
            p.product_id, 
            p.product_title, 
            b.brand_title, 
            COUNT(DISTINCT o.orders_id) AS total_orders,
            SUM(oi.order_item_quantity) AS total_quantity_sold,
            ROUND(SUM(oi.order_item_quantity * oi.order_item_price), 2) AS total_revenue,
            ROUND(AVG(oi.order_item_price), 2) AS average_item_price
        FROM product AS p
        INNER JOIN brand AS b ON b.brand_id = p.brand_id
        INNER JOIN order_item AS oi ON p.product_id = oi.product_id
        INNER JOIN orders AS o ON o.orders_id = oi.orders_id
        WHERE o.orders_status = 'Delivered'
        GROUP BY p.product_id, p.product_title, b.brand_title
        HAVING COUNT(DISTINCT o.orders_id) >= 5
        )
        SELECT
            product_sales.*,
            ROW_NUMBER() OVER (
            ORDER BY total_revenue DESC, product_id 
        ) AS product_rank
        FROM product_sales
        ORDER BY total_revenue DESC, product_id 
        LIMIT ${limit}
```

### Пояснення
* `WITH` створює тимчасовий `product_sales`, у якому обчислюються основні показники продажів для кожного товару
* `INNER JOIN` об'єднує таблиці `product`, `brand`, `order_item` та `orders`, щоб отримати інформацію про товари, їхні бренди та продажі
* `orders_status = 'Delivered'` враховує лише доставлені замовлення
* `GROUP BY` групує записи за id товару, його назвою та брендом.
* `COUNT(DISTINCT o.orders_id)` обчислює кількість унікальних замовлень, у яких був проданий товар
* `SUM(oi.order_item_quantity)` обчислює загальну кількість проданих одиниць товару
* `SUM(oi.order_item_quantity * oi.order_item_price)` обчислює загальний дохід від продажу товару
* `AVG(oi.order_item_price)` визначає середню ціну товару в позиціях замовлень
* `HAVING COUNT(DISTINCT o.orders_id) >= 5` залишає лише товари, які були мінімум у п'яти різних доставлених замовленнях
* `ROW_NUMBER() OVER (...)` присвоює кожному товару порядковий номер відповідно до його доходу
* `ORDER BY` сортує товари за спаданням доходу. Якщо дохід однаковий, додаткове сортування виконується за id товару
* `LIMIT` обмежує кількість товарів, які потрапляють до рейтингу

### Приклад виводу

| product_id | product_title | brand_title | total_orders | total_quantity_sold | total_revenue | average_item_price | product_rank |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 2 | Mascara | Dior | 5 | 6 | 7500 | 1250 | 1 |
| 3 | Moisturizing Cream | Cerave | 5 | 7 | 4340 | 620 | 2 |
| 1 | Lipgloss | Kiko Milano | 5 | 9 | 4050 | 450 | 3 |