--
-- PostgreSQL database schema
-- ВЕБ-САЙТ ПРЕДПРИЯТИЯ ПО СБОРКЕ КОМПЬЮТЕРОВ С АВТОМАТИЗИРОВАННОЙ СИСТЕМОЙ РАСЧЁТА ОПТИМАЛЬНОЙ СТОИМОСТИ КОМПЛЕКТУЮЩИХ
--

-- Создание последовательностей
CREATE SEQUENCE IF NOT EXISTS public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE IF NOT EXISTS public.category_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE IF NOT EXISTS public.component_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE IF NOT EXISTS public.computer_build_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE IF NOT EXISTS public.build_component_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE IF NOT EXISTS public.order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE IF NOT EXISTS public.comment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE IF NOT EXISTS public.order_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

-- Таблица пользователей
CREATE TABLE IF NOT EXISTS public.users (
    id integer NOT NULL DEFAULT nextval('public.users_id_seq'::regclass),
    username character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    role character varying(50) DEFAULT 'user'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    CONSTRAINT users_pkey PRIMARY KEY (id),
    CONSTRAINT users_username_key UNIQUE (username),
    CONSTRAINT users_email_key UNIQUE (email)
);

-- Таблица категорий комплектующих
CREATE TABLE IF NOT EXISTS public.category (
    id integer NOT NULL DEFAULT nextval('public.category_id_seq'::regclass),
    name character varying(255) NOT NULL,
    description text,
    CONSTRAINT category_pkey PRIMARY KEY (id),
    CONSTRAINT category_name_key UNIQUE (name)
);

-- Таблица комплектующих (без внешних ключей в CREATE TABLE)
CREATE TABLE IF NOT EXISTS public.component (
    id integer NOT NULL DEFAULT nextval('public.component_id_seq'::regclass),
    name character varying(255) NOT NULL,
    description text,
    category_id integer NOT NULL,
    price numeric(10,2) NOT NULL,
    stock_quantity integer NOT NULL DEFAULT 0,
    specifications jsonb,
    image_url character varying(500),
    created_at timestamp without time zone DEFAULT now(),
    CONSTRAINT component_pkey PRIMARY KEY (id)
);

-- Таблица сборок компьютеров (без внешних ключей в CREATE TABLE)
CREATE TABLE IF NOT EXISTS public.computer_build (
    id integer NOT NULL DEFAULT nextval('public.computer_build_id_seq'::regclass),
    user_id integer,
    name character varying(255) NOT NULL,
    description text,
    total_price numeric(10,2) NOT NULL DEFAULT 0,
    status character varying(50) DEFAULT 'draft'::character varying,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    CONSTRAINT computer_build_pkey PRIMARY KEY (id)
);

-- Таблица компонентов в сборке (без внешних ключей в CREATE TABLE)
CREATE TABLE IF NOT EXISTS public.build_component (
    id integer NOT NULL DEFAULT nextval('public.build_component_id_seq'::regclass),
    build_id integer NOT NULL,
    component_id integer NOT NULL,
    quantity integer NOT NULL DEFAULT 1,
    CONSTRAINT build_component_pkey PRIMARY KEY (id),
    CONSTRAINT build_component_unique UNIQUE (build_id, component_id)
);

-- Таблица заказов (без внешних ключей в CREATE TABLE)
CREATE TABLE IF NOT EXISTS public.orders (
    id integer NOT NULL DEFAULT nextval('public.order_id_seq'::regclass),
    user_id integer,
    build_id integer,
    order_date timestamp without time zone DEFAULT now(),
    total_amount numeric(10,2) NOT NULL,
    status character varying(50) DEFAULT 'pending'::character varying,
    CONSTRAINT orders_pkey PRIMARY KEY (id)
);

-- Таблица товаров в заказе (без внешних ключей в CREATE TABLE)
CREATE TABLE IF NOT EXISTS public.order_item (
    id integer NOT NULL DEFAULT nextval('public.order_item_id_seq'::regclass),
    order_id integer NOT NULL,
    component_id integer NOT NULL,
    quantity integer NOT NULL DEFAULT 1,
    price numeric(10,2) NOT NULL,
    CONSTRAINT order_item_pkey PRIMARY KEY (id)
);

-- Таблица комментариев/отзывов (без внешних ключей в CREATE TABLE)
CREATE TABLE IF NOT EXISTS public.comment (
    id integer NOT NULL DEFAULT nextval('public.comment_id_seq'::regclass),
    user_id integer,
    build_id integer,
    component_id integer,
    text text NOT NULL,
    rating integer CHECK (rating >= 1 AND rating <= 5),
    created_at timestamp without time zone DEFAULT now(),
    CONSTRAINT comment_pkey PRIMARY KEY (id)
);

-- Добавление внешних ключей через ALTER TABLE (с проверкой существования)
DO $$
BEGIN
    -- Внешний ключ для component -> category
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'component_category_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'component' 
        AND column_name = 'category_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'category' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.component
        ADD CONSTRAINT component_category_id_fkey 
        FOREIGN KEY (category_id) REFERENCES public.category(id) ON DELETE RESTRICT;
    END IF;

    -- Внешний ключ для computer_build -> users
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'computer_build_user_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'computer_build' 
        AND column_name = 'user_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'users' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.computer_build
        ADD CONSTRAINT computer_build_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;
    END IF;

    -- Внешний ключ для build_component -> computer_build
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'build_component_build_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'build_component' 
        AND column_name = 'build_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'computer_build' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.build_component
        ADD CONSTRAINT build_component_build_id_fkey 
        FOREIGN KEY (build_id) REFERENCES public.computer_build(id) ON DELETE CASCADE;
    END IF;

    -- Внешний ключ для build_component -> component
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'build_component_component_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'build_component' 
        AND column_name = 'component_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'component' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.build_component
        ADD CONSTRAINT build_component_component_id_fkey 
        FOREIGN KEY (component_id) REFERENCES public.component(id) ON DELETE CASCADE;
    END IF;

    -- Внешний ключ для orders -> users
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'orders_user_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'orders' 
        AND column_name = 'user_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'users' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.orders
        ADD CONSTRAINT orders_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;
    END IF;

    -- Внешний ключ для orders -> computer_build
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'orders_build_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'orders' 
        AND column_name = 'build_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'computer_build' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.orders
        ADD CONSTRAINT orders_build_id_fkey 
        FOREIGN KEY (build_id) REFERENCES public.computer_build(id) ON DELETE SET NULL;
    END IF;

    -- Внешний ключ для comment -> users
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'comment_user_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'comment' 
        AND column_name = 'user_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'users' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.comment
        ADD CONSTRAINT comment_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
    END IF;

    -- Внешний ключ для comment -> computer_build
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'comment_build_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'comment' 
        AND column_name = 'build_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'computer_build' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.comment
        ADD CONSTRAINT comment_build_id_fkey 
        FOREIGN KEY (build_id) REFERENCES public.computer_build(id) ON DELETE CASCADE;
    END IF;

    -- Внешний ключ для comment -> component
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'comment_component_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'comment' 
        AND column_name = 'component_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'component' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.comment
        ADD CONSTRAINT comment_component_id_fkey 
        FOREIGN KEY (component_id) REFERENCES public.component(id) ON DELETE CASCADE;
    END IF;

    -- Внешний ключ для order_item -> orders
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'order_item_order_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'order_item' 
        AND column_name = 'order_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'orders' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.order_item
        ADD CONSTRAINT order_item_order_id_fkey 
        FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;
    END IF;

    -- Внешний ключ для order_item -> component
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'order_item_component_id_fkey'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'order_item' 
        AND column_name = 'component_id'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'component' 
        AND column_name = 'id'
    ) THEN
        ALTER TABLE public.order_item
        ADD CONSTRAINT order_item_component_id_fkey 
        FOREIGN KEY (component_id) REFERENCES public.component(id) ON DELETE RESTRICT;
    END IF;
END $$;

-- Индексы для оптимизации запросов
CREATE INDEX IF NOT EXISTS idx_component_category ON public.component(category_id);
CREATE INDEX IF NOT EXISTS idx_component_price ON public.component(price);
CREATE INDEX IF NOT EXISTS idx_build_user ON public.computer_build(user_id);
CREATE INDEX IF NOT EXISTS idx_build_component_build ON public.build_component(build_id);
CREATE INDEX IF NOT EXISTS idx_build_component_component ON public.build_component(component_id);
CREATE INDEX IF NOT EXISTS idx_order_user ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_order_build ON public.orders(build_id);
CREATE INDEX IF NOT EXISTS idx_order_item_order ON public.order_item(order_id);
CREATE INDEX IF NOT EXISTS idx_order_item_component ON public.order_item(component_id);

-- Вставка тестовых данных

-- Категории комплектующих
INSERT INTO public.category (id, name, description) VALUES
(1, 'Процессоры', 'Центральные процессоры (CPU) для настольных компьютеров')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.category (id, name, description) VALUES
(2, 'Видеокарты', 'Графические процессоры (GPU) для игр и работы с графикой')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.category (id, name, description) VALUES
(3, 'Материнские платы', 'Основные платы для подключения всех компонентов')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.category (id, name, description) VALUES
(4, 'Оперативная память', 'Модули RAM для временного хранения данных')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.category (id, name, description) VALUES
(5, 'Накопители', 'SSD и HDD диски для хранения данных')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.category (id, name, description) VALUES
(6, 'Блоки питания', 'Источники питания для компьютера')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.category (id, name, description) VALUES
(7, 'Корпуса', 'Корпуса для системного блока')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.category (id, name, description) VALUES
(8, 'Охлаждение', 'Кулеры и системы охлаждения')
ON CONFLICT (id) DO NOTHING;

-- Процессоры
INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(1, 'Intel Core i5-12400F', '6 ядер, 12 потоков, 2.5-4.4 GHz', 1, 15990.00, 15, 
 '{"cores": 6, "threads": 12, "base_frequency": "2.5 GHz", "max_frequency": "4.4 GHz", "socket": "LGA1700", "tdp": "65W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(2, 'Intel Core i7-12700K', '12 ядер, 20 потоков, 3.6-5.0 GHz', 1, 28990.00, 8, 
 '{"cores": 12, "threads": 20, "base_frequency": "3.6 GHz", "max_frequency": "5.0 GHz", "socket": "LGA1700", "tdp": "125W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(3, 'AMD Ryzen 5 5600X', '6 ядер, 12 потоков, 3.7-4.6 GHz', 1, 16990.00, 12, 
 '{"cores": 6, "threads": 12, "base_frequency": "3.7 GHz", "max_frequency": "4.6 GHz", "socket": "AM4", "tdp": "65W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(4, 'AMD Ryzen 7 5800X', '8 ядер, 16 потоков, 3.8-4.7 GHz', 1, 24990.00, 10, 
 '{"cores": 8, "threads": 16, "base_frequency": "3.8 GHz", "max_frequency": "4.7 GHz", "socket": "AM4", "tdp": "105W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Видеокарты
INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(5, 'NVIDIA GeForce RTX 3060', '12GB GDDR6, 192-bit', 2, 32990.00, 6, 
 '{"memory": "12GB", "memory_type": "GDDR6", "bus_width": "192-bit", "power_consumption": "170W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(6, 'NVIDIA GeForce RTX 3070', '8GB GDDR6, 256-bit', 2, 45990.00, 4, 
 '{"memory": "8GB", "memory_type": "GDDR6", "bus_width": "256-bit", "power_consumption": "220W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(7, 'AMD Radeon RX 6600 XT', '8GB GDDR6, 128-bit', 2, 27990.00, 8, 
 '{"memory": "8GB", "memory_type": "GDDR6", "bus_width": "128-bit", "power_consumption": "160W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(8, 'AMD Radeon RX 6700 XT', '12GB GDDR6, 192-bit', 2, 38990.00, 5, 
 '{"memory": "12GB", "memory_type": "GDDR6", "bus_width": "192-bit", "power_consumption": "230W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Материнские платы
INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(9, 'ASUS TUF GAMING B550M-PLUS', 'AMD B550, Socket AM4, mATX', 3, 8990.00, 10, 
 '{"chipset": "B550", "socket": "AM4", "form_factor": "mATX", "ram_slots": 4, "max_ram": "128GB"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(10, 'MSI MAG B660M MORTAR', 'Intel B660, Socket LGA1700, mATX', 3, 10990.00, 8, 
 '{"chipset": "B660", "socket": "LGA1700", "form_factor": "mATX", "ram_slots": 4, "max_ram": "128GB"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(11, 'Gigabyte X570 AORUS ELITE', 'AMD X570, Socket AM4, ATX', 3, 15990.00, 6, 
 '{"chipset": "X570", "socket": "AM4", "form_factor": "ATX", "ram_slots": 4, "max_ram": "128GB"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Оперативная память
INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(12, 'Corsair Vengeance LPX 16GB (2x8GB) DDR4-3200', '16GB DDR4, 3200MHz, CL16', 4, 4990.00, 20, 
 '{"capacity": "16GB", "modules": 2, "speed": "3200MHz", "type": "DDR4", "latency": "CL16"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(13, 'Kingston FURY Beast 32GB (2x16GB) DDR4-3600', '32GB DDR4, 3600MHz, CL18', 4, 8990.00, 15, 
 '{"capacity": "32GB", "modules": 2, "speed": "3600MHz", "type": "DDR4", "latency": "CL18"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(14, 'G.Skill Trident Z RGB 32GB (2x16GB) DDR4-3600', '32GB DDR4, 3600MHz, CL16, RGB', 4, 11990.00, 12, 
 '{"capacity": "32GB", "modules": 2, "speed": "3600MHz", "type": "DDR4", "latency": "CL16", "rgb": true}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Накопители
INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(15, 'Samsung 980 PRO 1TB NVMe SSD', '1TB M.2 NVMe PCIe 4.0', 5, 9990.00, 18, 
 '{"capacity": "1TB", "type": "NVMe SSD", "interface": "PCIe 4.0", "read_speed": "7000 MB/s", "write_speed": "5000 MB/s"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(16, 'WD Blue SN570 1TB NVMe SSD', '1TB M.2 NVMe PCIe 3.0', 5, 5990.00, 25, 
 '{"capacity": "1TB", "type": "NVMe SSD", "interface": "PCIe 3.0", "read_speed": "3500 MB/s", "write_speed": "3000 MB/s"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(17, 'Seagate BarraCuda 2TB HDD', '2TB 7200RPM SATA III', 5, 4490.00, 30, 
 '{"capacity": "2TB", "type": "HDD", "interface": "SATA III", "rpm": 7200}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Блоки питания
INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(18, 'Corsair RM750x 750W 80+ Gold', '750W, модульный, 80+ Gold', 6, 8990.00, 12, 
 '{"power": "750W", "efficiency": "80+ Gold", "modular": true, "pcie_connectors": 4}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(19, 'be quiet! Straight Power 11 650W 80+ Gold', '650W, модульный, 80+ Gold', 6, 7990.00, 10, 
 '{"power": "650W", "efficiency": "80+ Gold", "modular": true, "pcie_connectors": 2}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(20, 'Seasonic Focus GX-850 850W 80+ Gold', '850W, модульный, 80+ Gold', 6, 10990.00, 8, 
 '{"power": "850W", "efficiency": "80+ Gold", "modular": true, "pcie_connectors": 4}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Корпуса
INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(21, 'Fractal Design Define 7 Compact', 'Mid-tower, звукоизоляция, без окна', 7, 8990.00, 10, 
 '{"form_factor": "Mid-tower", "side_panel": "solid", "fans_included": 2, "max_gpu_length": "360mm"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(22, 'NZXT H510 Flow', 'Mid-tower, с окном, хорошая вентиляция', 7, 6990.00, 15, 
 '{"form_factor": "Mid-tower", "side_panel": "tempered_glass", "fans_included": 2, "max_gpu_length": "381mm"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(23, 'Corsair 4000D Airflow', 'Mid-tower, отличная вентиляция', 7, 7990.00, 12, 
 '{"form_factor": "Mid-tower", "side_panel": "tempered_glass", "fans_included": 2, "max_gpu_length": "360mm"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Охлаждение
INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(24, 'Noctua NH-D15', 'Башенный кулер, 2 вентилятора, 140mm', 8, 6990.00, 8, 
 '{"type": "air", "height": "165mm", "fans": 2, "fan_size": "140mm", "tdp": "220W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(25, 'be quiet! Dark Rock Pro 4', 'Башенный кулер, 2 вентилятора, 135mm', 8, 5990.00, 10, 
 '{"type": "air", "height": "163mm", "fans": 2, "fan_size": "135mm", "tdp": "250W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.component (id, name, description, category_id, price, stock_quantity, specifications) VALUES
(26, 'Corsair iCUE H100i RGB PRO XT', 'AIO водяное охлаждение, 240mm, RGB', 8, 9990.00, 6, 
 '{"type": "aio", "radiator_size": "240mm", "rgb": true, "tdp": "250W"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Тестовые пользователи
INSERT INTO public.users (id, username, password_hash, email, role) VALUES
(1, 'admin', '$2a$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZq', 'admin@example.com', 'admin')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.users (id, username, password_hash, email, role) VALUES
(2, 'user1', '$2a$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZq', 'user1@example.com', 'user')
ON CONFLICT (id) DO NOTHING;

-- Готовые сборки
INSERT INTO public.computer_build (id, user_id, name, description, total_price, status) VALUES
(1, 1, 'Игровой старт', 'Сбалансированная сборка для Full HD игр и учебы', 91920.00, 'ready'),
(2, 1, 'Производительность PRO', 'Мощная станция для рендеринга и стриминга', 135920.00, 'ready'),
(3, 1, 'Эффективный офис', 'Тихий и экономичный ПК для работы и учебы', 85420.00, 'ready')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.build_component (id, build_id, component_id, quantity) VALUES
(1, 1, 1, 1),
(2, 1, 5, 1),
(3, 1, 10, 1),
(4, 1, 12, 1),
(5, 1, 16, 1),
(6, 1, 19, 1),
(7, 1, 22, 1),
(8, 1, 25, 1),
(9, 2, 2, 1),
(10, 2, 6, 1),
(11, 2, 10, 1),
(12, 2, 14, 1),
(13, 2, 15, 1),
(14, 2, 18, 1),
(15, 2, 21, 1),
(16, 2, 26, 1),
(17, 3, 3, 1),
(18, 3, 7, 1),
(19, 3, 9, 1),
(20, 3, 12, 1),
(21, 3, 17, 1),
(22, 3, 19, 1),
(23, 3, 23, 1),
(24, 3, 25, 1)
ON CONFLICT (id) DO NOTHING;

-- Добавление поля avatar_url в таблицу users (если его нет)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'users' 
        AND column_name = 'avatar_url'
    ) THEN
        ALTER TABLE public.users ADD COLUMN avatar_url character varying(500);
    END IF;
END $$;

-- Обновление последовательностей
SELECT setval('public.users_id_seq', COALESCE((SELECT MAX(id) FROM public.users), 1), true);
SELECT setval('public.category_id_seq', COALESCE((SELECT MAX(id) FROM public.category), 1), true);
SELECT setval('public.component_id_seq', COALESCE((SELECT MAX(id) FROM public.component), 1), true);
SELECT setval('public.computer_build_id_seq', COALESCE((SELECT MAX(id) FROM public.computer_build), 1), true);
SELECT setval('public.build_component_id_seq', COALESCE((SELECT MAX(id) FROM public.build_component), 1), true);
SELECT setval('public.order_id_seq', COALESCE((SELECT MAX(id) FROM public.orders), 1), true);
SELECT setval('public.comment_id_seq', COALESCE((SELECT MAX(id) FROM public.comment), 1), true);
SELECT setval('public.order_item_id_seq', COALESCE((SELECT MAX(id) FROM public.order_item), 1), true);
