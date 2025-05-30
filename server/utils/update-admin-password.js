const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');


dotenv.config();


const adminPassword = 'admin123';
const userPassword = 'user123';


mongoose
    .connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hotel-management', {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
    .then(async () => {
        console.log('✅ MongoDB连接成功，准备更新密码...');

        try {
            
            const User = mongoose.connection.collection('users');

            
            const admin = await User.findOne({ username: 'admin' });

            if (!admin) {
                console.error('❌ 未找到admin用户，请先运行 npm run seed 初始化数据');
                process.exit(1);
            }

            console.log('找到admin用户:');
            console.log(`用户ID: ${admin._id}`);
            console.log(`用户名: ${admin.username}`);

            
            const adminSalt = await bcrypt.genSalt(10);
            const adminHashedPassword = await bcrypt.hash(adminPassword, adminSalt);

            
            const adminResult = await User.updateOne(
                { username: 'admin' },
                { $set: { password: adminHashedPassword } }
            );

            if (adminResult.modifiedCount === 1) {
                console.log(`\n✅ 管理员密码已成功更新为: ${adminPassword}`);
            } else {
                console.log('\n❌ 更新管理员密码失败!');
            }

            
            const regularUsers = await User.find({ role: 'user' }).toArray();

            if (regularUsers.length === 0) {
                console.log('\n❔ 未找到普通用户，跳过普通用户密码更新');
            } else {
                console.log(`\n找到 ${regularUsers.length} 个普通用户，开始更新密码...`);

                
                const userSalt = await bcrypt.genSalt(10);
                const userHashedPassword = await bcrypt.hash(userPassword, userSalt);

                
                const userResult = await User.updateMany(
                    { role: 'user' },
                    { $set: { password: userHashedPassword } }
                );

                if (userResult.modifiedCount > 0) {
                    console.log(`✅ 已成功更新 ${userResult.modifiedCount} 个普通用户密码为: ${userPassword}`);
                } else {
                    console.log('\n❌ 更新普通用户密码失败!');
                }
            }

            console.log('\n🔐 密码更新完成，现在您可以使用以下凭据登录:');
            console.log(`管理员 - 用户名: admin, 密码: ${adminPassword}`);
            console.log(`普通用户 - 密码: ${userPassword}`);

        } catch (err) {
            console.error('更新过程中出错:', err);
        } finally {
            mongoose.connection.close();
            process.exit(0);
        }
    })
    .catch(err => {
        console.error('❌ MongoDB连接失败:', err);
        console.log('\n请检查:');
        console.log('1. MongoDB服务是否已启动');
        console.log('2. 连接URI是否正确');
        console.log('3. 数据库是否存在');
        process.exit(1);
    }); 