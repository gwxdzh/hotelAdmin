const mongoose = require('mongoose');
const dotenv = require('dotenv');


dotenv.config();


mongoose
    .connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hotel-management', {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
    .then(() => {
        console.log('✅ MongoDB连接成功');

        
        mongoose.connection.db.listCollections().toArray((err, collections) => {
            if (err) {
                console.error('获取集合列表失败:', err);
                process.exit(1);
            }

            
            console.log('\n数据库中的集合:');
            collections.forEach(collection => {
                console.log(`- ${collection.name}`);
            });

            console.log('\n🛈 提示: 如果没有看到预期的集合，请运行 npm run seed 导入初始数据');
            process.exit(0);
        });
    })
    .catch(err => {
        console.error('❌ MongoDB连接失败:', err);
        console.log('\n请检查:');
        console.log('1. MongoDB服务是否已启动');
        console.log('2. 连接URI是否正确');
        console.log('3. 数据库是否存在');
        process.exit(1);
    }); 