-- El centro no tiene la figura de prefectura: quien valida salidas en el portón
-- es la subdirección. Se renombra el valor del enum para conservar usuarios,
-- marcas y auditoría histórica sin recrear nada.
alter type rol rename value 'prefecto' to 'subdirector';
