ALTER TABLE item_images RENAME TO model_images;
ALTER TABLE model_images RENAME CONSTRAINT item_images_pkey TO model_images_pkey;
ALTER TABLE model_images RENAME CONSTRAINT item_images_model_id_fkey TO model_images_model_id_fkey;
ALTER SEQUENCE item_images_id_seq RENAME TO model_images_id_seq;
